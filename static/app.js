document.addEventListener('DOMContentLoaded', () => {
    const dropZone = document.getElementById('dropZone');
    const fileInput = document.getElementById('fileInput');
    const fileList = document.getElementById('fileList');
    const processBtn = document.getElementById('processBtn');
    const clearBtn = document.getElementById('clearBtn');
    const resultsSection = document.getElementById('resultsSection');
    const results = document.getElementById('results');
    const loadingOverlay = document.getElementById('loadingOverlay');

    let selectedFiles = [];

    // Drag and drop handlers
    dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.classList.add('drag-over');
    });

    dropZone.addEventListener('dragleave', () => {
        dropZone.classList.remove('drag-over');
    });

    dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.classList.remove('drag-over');
        handleFiles(e.dataTransfer.files);
    });

    dropZone.addEventListener('click', () => {
        fileInput.click();
    });

    fileInput.addEventListener('change', () => {
        handleFiles(fileInput.files);
        fileInput.value = '';
    });

    function handleFiles(files) {
        const imageFiles = Array.from(files).filter(f => f.type.startsWith('image/'));
        selectedFiles = [...selectedFiles, ...imageFiles];
        updateFileList();
    }

    function updateFileList() {
        fileList.innerHTML = '';

        selectedFiles.forEach((file, index) => {
            const item = document.createElement('div');
            item.className = 'file-item';
            item.innerHTML = `
                <span class="filename">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                        <circle cx="8.5" cy="8.5" r="1.5"/>
                        <polyline points="21 15 16 10 5 21"/>
                    </svg>
                    ${file.name}
                </span>
                <button class="remove-btn" data-index="${index}">&times;</button>
            `;
            fileList.appendChild(item);
        });

        // Add remove handlers
        fileList.querySelectorAll('.remove-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const index = parseInt(btn.dataset.index);
                selectedFiles.splice(index, 1);
                updateFileList();
            });
        });

        processBtn.disabled = selectedFiles.length === 0;
        clearBtn.disabled = selectedFiles.length === 0;
    }

    clearBtn.addEventListener('click', () => {
        selectedFiles = [];
        updateFileList();
        resultsSection.classList.remove('visible');
        results.innerHTML = '';
    });

    processBtn.addEventListener('click', async () => {
        if (selectedFiles.length === 0) return;

        loadingOverlay.classList.add('visible');
        results.innerHTML = '';

        try {
            const formData = new FormData();
            selectedFiles.forEach(file => {
                formData.append('files', file);
            });

            const response = await fetch('/api/ocr/batch', {
                method: 'POST',
                body: formData
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();
            displayResults(data.results);
        } catch (error) {
            results.innerHTML = `
                <div class="result-card error">
                    <div class="content error-message">Error: ${error.message}</div>
                </div>
            `;
        } finally {
            loadingOverlay.classList.remove('visible');
            resultsSection.classList.add('visible');
        }
    });

    function displayResults(resultData) {
        results.innerHTML = '';

        resultData.forEach(item => {
            const card = document.createElement('div');
            card.className = `result-card ${item.success ? '' : 'error'}`;

            if (item.success) {
                card.innerHTML = `
                    <div class="filename">${item.filename}</div>
                    <div class="content">${escapeHtml(item.result)}</div>
                    <button class="copy-btn">Copy to Clipboard</button>
                `;

                card.querySelector('.copy-btn').addEventListener('click', () => {
                    navigator.clipboard.writeText(item.result).then(() => {
                        const btn = card.querySelector('.copy-btn');
                        btn.textContent = 'Copied!';
                        setTimeout(() => {
                            btn.textContent = 'Copy to Clipboard';
                        }, 2000);
                    });
                });
            } else {
                card.innerHTML = `
                    <div class="filename">${item.filename}</div>
                    <div class="content error-message">${escapeHtml(item.error)}</div>
                `;
            }

            results.appendChild(card);
        });
    }

    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
});
