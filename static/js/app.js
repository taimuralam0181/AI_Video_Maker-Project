document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('videoProjectForm');
    const button = document.getElementById('generateButton');
    const loadingBox = document.getElementById('loadingBox');
    const wizardProgressBar = document.getElementById('wizardProgressBar');
    const wizardProgressText = document.getElementById('wizardProgressText');
    const stepIndicators = document.querySelectorAll('[data-step-indicator]');
    const stepPanels = document.querySelectorAll('[data-step-panel]');
    const initialWizardStepScript = document.getElementById('initial-wizard-step');

    const goToStep = (step) => {
        stepIndicators.forEach((item) => {
            item.classList.toggle('is-active', item.dataset.stepIndicator === String(step));
        });
        stepPanels.forEach((panel) => {
            panel.classList.toggle('d-none', panel.dataset.stepPanel !== String(step));
        });
    };

    document.querySelectorAll('.wizard-next, .wizard-prev').forEach((stepButton) => {
        stepButton.addEventListener('click', () => {
            goToStep(stepButton.dataset.goStep);
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    });

    if (stepPanels.length > 0) {
        const initialStep = initialWizardStepScript ? JSON.parse(initialWizardStepScript.textContent || '1') : 1;
        goToStep(initialStep);
    }

    if (form && button && loadingBox) {
        form.addEventListener('submit', () => {
            button.disabled = true;
            button.textContent = 'Generating...';
            loadingBox.classList.remove('d-none');
            const stages = [
                { width: '22%', text: 'Validating project form and uploaded assets...' },
                { width: '48%', text: 'Preparing scenes, overlays, and reusable media...' },
                { width: '74%', text: 'Assembling timeline and audio layers...' },
                { width: '100%', text: 'Rendering final MP4 output...' },
            ];
            stages.forEach((stage, index) => {
                window.setTimeout(() => {
                    if (wizardProgressBar) {
                        wizardProgressBar.style.width = stage.width;
                    }
                    if (wizardProgressText) {
                        wizardProgressText.textContent = stage.text;
                    }
                }, index * 900);
            });
        });
    }

    const selectedAssetsPayload = document.getElementById('selectedAssetsPayload');
    const bulkImportButton = document.getElementById('bulkImportButton');
    const searchResultCheckboxes = document.querySelectorAll('.search-result-checkbox');

    const syncSelectedAssets = () => {
        if (!selectedAssetsPayload || !bulkImportButton) {
            return;
        }

        const selectedAssets = Array.from(searchResultCheckboxes)
            .filter((checkbox) => checkbox.checked)
            .map((checkbox) => JSON.parse(checkbox.dataset.asset));

        selectedAssetsPayload.value = JSON.stringify(selectedAssets);
        bulkImportButton.disabled = selectedAssets.length === 0;
        bulkImportButton.textContent = selectedAssets.length > 0 ? `Import Selected (${selectedAssets.length})` : 'Import Selected';
    };

    searchResultCheckboxes.forEach((checkbox) => {
        checkbox.addEventListener('change', syncSelectedAssets);
    });
    syncSelectedAssets();

    document.querySelectorAll('.ajax-form').forEach((ajaxForm) => {
        ajaxForm.addEventListener('submit', async (event) => {
            event.preventDefault();

            const submitButton = ajaxForm.querySelector('button[type="submit"]');
            const originalText = submitButton ? submitButton.textContent : '';
            if (submitButton) {
                submitButton.disabled = true;
                submitButton.textContent = 'Processing...';
            }

            try {
                const response = await fetch(ajaxForm.action, {
                    method: 'POST',
                    body: new FormData(ajaxForm),
                    headers: {
                        'X-Requested-With': 'XMLHttpRequest',
                    },
                });

                const data = await response.json();
                if (!response.ok || !data.success) {
                    throw new Error(data.message || 'Request failed.');
                }

                window.location.reload();
            } catch (error) {
                window.alert(error.message);
            } finally {
                if (submitButton) {
                    submitButton.disabled = false;
                    submitButton.textContent = originalText;
                }
            }
        });
    });

    const previewScript = document.getElementById('reuse-preview-map');
    const previewGrid = document.getElementById('reusePreviewGrid');
    const presetScript = document.getElementById('preset-suggestions-map');

    if (previewScript && previewGrid) {
        const previewMap = JSON.parse(previewScript.textContent || '{}');
        const targetIds = ['id_existing_logo', 'id_existing_audio', 'id_existing_voice'];

        const renderPreviewCards = () => {
            const selectedTokens = [];

            targetIds.forEach((id) => {
                const field = document.getElementById(id);
                if (field && field.value) {
                    selectedTokens.push(field.value);
                }
            });

            document.querySelectorAll('input[name="existing_images"]:checked, input[name="existing_video_clips"]:checked').forEach((input) => {
                if (input.value) {
                    selectedTokens.push(input.value);
                }
            });

            previewGrid.innerHTML = '';

            const uniqueTokens = [...new Set(selectedTokens)].filter((token) => previewMap[token]);
            if (uniqueTokens.length === 0) {
                previewGrid.innerHTML = `
                    <div class="col-12">
                        <div class="empty-state py-4 mb-0" id="reusePreviewEmpty">
                            <h6 class="mb-1">No reused asset selected yet</h6>
                            <p class="mb-0">Pick a logo, image, clip, or audio asset from the library to preview it here.</p>
                        </div>
                    </div>
                `;
                return;
            }

            uniqueTokens.forEach((token) => {
                const item = previewMap[token];
                const col = document.createElement('div');
                col.className = 'col-md-6';

                let mediaMarkup = `<div class="library-icon">${item.label}</div>`;
                if (item.is_image) {
                    mediaMarkup = `<img src="${item.preview_url}" alt="${item.filename}">`;
                } else if (item.is_video) {
                    mediaMarkup = `<video controls><source src="${item.asset_url}"></video>`;
                } else if (item.is_audio) {
                    mediaMarkup = `<audio controls class="w-100"><source src="${item.asset_url}"></audio>`;
                }

                col.innerHTML = `
                    <div class="mini-preview-card">
                        <div class="mini-preview-frame">${mediaMarkup}</div>
                        <span class="status-badge status-draft">${item.label}</span>
                        <h6 class="mt-2 mb-1">${item.filename}</h6>
                        <p class="text-secondary small mb-0">Provider: ${item.provider}</p>
                    </div>
                `;
                previewGrid.appendChild(col);
            });
        };

        targetIds.forEach((id) => {
            const field = document.getElementById(id);
            if (field) {
                field.addEventListener('change', renderPreviewCards);
            }
        });

        document.querySelectorAll('input[name="existing_images"], input[name="existing_video_clips"]').forEach((input) => {
            input.addEventListener('change', renderPreviewCards);
        });

        renderPreviewCards();
    }

    if (presetScript) {
        const presetMap = JSON.parse(presetScript.textContent || '{}');
        const presetField = document.getElementById('id_template_preset');
        const titleField = document.getElementById('id_title');
        const descriptionField = document.getElementById('id_description');
        const scriptField = document.getElementById('id_script_text');

        if (presetField && titleField && descriptionField && scriptField) {
            presetField.addEventListener('change', () => {
                const preset = presetMap[presetField.value];
                if (!preset) {
                    return;
                }

                if (!titleField.value.trim()) {
                    titleField.value = preset.title;
                }
                if (!descriptionField.value.trim()) {
                    descriptionField.value = preset.description;
                }
                if (!scriptField.value.trim()) {
                    scriptField.value = preset.script_text;
                }
            });
        }
    }
});
