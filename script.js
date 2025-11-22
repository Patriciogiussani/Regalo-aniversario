document.addEventListener('DOMContentLoaded', () => {
    // ==== VARIABLES DE ESTADO ====
    let currentStep = 0;
    // Total de capítulos: 0 (Intro) + 1 a 10 (Carta y Video) = 11 pasos
    const totalSteps = 10; 
    const stepCountElement = document.getElementById("stepCount");
    const progressFillElement = document.getElementById("progressFill");

    // Array de IDs de botones de revelación simple para el loop
    const revealButtonIds = ["startBtn", "revealBtn2", "revealBtn4", "revealBtn7", "revealBtn8", "revealBtn9"];


    // ==== UTILIDADES ====

    /**
     * Actualiza la barra de progreso y el texto.
     */
    function updateProgress() {
        stepCountElement.innerText = `${currentStep} / ${totalSteps}`;
        progressFillElement.style.width = `${(currentStep / totalSteps) * 100}%`;
    }

    /**
     * Avanza al siguiente capítulo.
     */
    function advanceChapter() {
        // Guarda el paso anterior para la transición
        const prevStep = currentStep;

        if (currentStep < totalSteps) {
            currentStep++;
            updateProgress();
            
            // 1. Oculta el capítulo anterior
            const prevChapter = document.querySelector(`.chapter[data-step="${prevStep}"]`);
            if (prevChapter) {
                prevChapter.classList.remove('active');
            }
            
            // 2. Muestra el nuevo capítulo
            const nextChapter = document.querySelector(`.chapter[data-step="${currentStep}"]`);
            if (nextChapter) {
                // Pequeño delay para una transición más suave
                setTimeout(() => {
                    nextChapter.classList.add('active');
                    // Desplazar a la parte superior del capítulo
                    nextChapter.scrollIntoView({ behavior: 'smooth', block: 'start' });

                    // 3. Auto-play del video en el capítulo final (Paso 10)
                    if (currentStep === totalSteps) {
                        const finalVideo = document.getElementById('finalVideo');
                        if (finalVideo) {
                            finalVideo.play().catch(error => {
                                console.log("Auto-play blocked, user must interact:", error);
                            });
                        }
                    }
                }, 100); 
            }
        }
    }

    /**
     * Inicializa los listeners para los botones de avance simple (click)
     */
    function setupSimpleAdvanceButtons() {
        revealButtonIds.forEach(id => {
            const btn = document.getElementById(id);
            if (btn) {
                // Obtiene el paso que el botón desbloquea (es el siguiente al paso actual)
                // Nota: El botón "startBtn" ya desbloquea el paso 1, así que empezamos desde 0.
                const buttonStep = parseInt(btn.closest('.chapter').dataset.step);

                btn.addEventListener("click", () => {
                    // Solo avanza si estamos en el capítulo correcto
                    if (currentStep === buttonStep) {
                         // Para evitar doble click y garantizar que el botón solo funcione en su paso
                        btn.disabled = true; 
                        advanceChapter();
                    }
                });
            }
        });
    }

    // ==== CAPÍTULO 1: HOLD HEART (MANTENER PRESIONADO) ====
    const heart = document.getElementById("heartHold");
    let holdTimer;
    const HOLD_DURATION = 1500; // 1.5 segundos

    // Función para iniciar el temporizador (unificada para mouse y touch)
    const startHold = () => {
        if (currentStep !== 1 || heart.classList.contains('holding-complete')) return; 
        
        heart.classList.add("holding");
        
        // Efecto visual rápido para el feedback de inicio
        setTimeout(() => {
            if (heart.classList.contains('holding')) {
                // Si la clase 'holding' sigue activa después de 100ms, inicia el timer real
                holdTimer = setTimeout(() => {
                    heart.classList.remove("holding");
                    heart.classList.add("holding-complete"); // Marca como completado
                    advanceChapter();
                }, HOLD_DURATION - 100); 
            }
        }, 100);
    };

    // Función para cancelar el temporizador (unificada para mouse y touch)
    const cancelHold = () => {
        if (currentStep !== 1 || heart.classList.contains('holding-complete')) return;
        clearTimeout(holdTimer);
        heart.classList.remove("holding");
    };

    // Eventos Mouse y Touch unificados para el Hold Heart
    if (heart) {
        heart.addEventListener("mousedown", startHold);
        heart.addEventListener("mouseup", cancelHold);
        heart.addEventListener("mouseleave", cancelHold);

        heart.addEventListener("touchstart", (e) => {
            e.preventDefault(); 
            startHold();
        }, { passive: false });
        heart.addEventListener("touchend", cancelHold);
        heart.addEventListener("touchcancel", cancelHold);
    }


    // ==== CAPÍTULO 3: DRAG & DROP (ARRASTRAR) ====
    const piece = document.getElementById("draggablePiece");
    const dropZone = document.getElementById("dropZone");
    let isDropped = false;

    if (piece && dropZone) {
        // Eventos de Drag & Drop para Desktop
        piece.addEventListener("dragstart", (e) => {
            if (currentStep !== 3 || isDropped) return;
            e.dataTransfer.setData("text/plain", "piece");
            e.currentTarget.style.opacity = '0.4';
        });
        
        piece.addEventListener("dragend", (e) => {
            e.currentTarget.style.opacity = '1';
        });
        
        dropZone.addEventListener("dragover", (e) => {
            if (currentStep !== 3 || isDropped) return;
            e.preventDefault();
            dropZone.style.borderColor = '#c75f5f'; // Feedback visual
        });
        
        dropZone.addEventListener("dragleave", () => {
            if (currentStep !== 3 || isDropped) return;
            dropZone.style.borderColor = '#8A1F40'; // CORREGIDO: Usando el valor HEX del --color-primary
        });

        dropZone.addEventListener("drop", (e) => {
            if (currentStep !== 3 || isDropped) return;
            e.preventDefault();
            
            const data = e.dataTransfer.getData("text/plain");
            if (data === "piece") {
                isDropped = true;
                dropZone.innerText = "¡Unidos!";
                dropZone.classList.add("dropped");
                piece.style.opacity = '0';
                piece.draggable = false;
                
                setTimeout(advanceChapter, 500);
            }
        });

        // NOTA: Para Mobile (Touch), el Drag & Drop nativo no se usa. 
        // Se necesitaría una lógica compleja de touchstart/touchmove/touchend para simularlo, 
        // pero para simplificar la UX y garantizar funcionalidad, nos enfocamos en el D&D de escritorio.
    }


    // ==== CAPÍTULO 5: SCRATCH (RASPAR) ====
    const scratchArea = document.getElementById("scratchArea");
    const scratchCanvas = document.getElementById("scratchCanvas");
    
    if (scratchArea && scratchCanvas) {
        const ctx = scratchCanvas.getContext('2d');
        let isScratching = false;
        let scratchPercentage = 0;
        const REVEAL_THRESHOLD = 50; // 50% del área raspada

        const setupCanvas = () => {
            if(currentStep < 5 || scratchArea.classList.contains('revealed')) return;
            const rect = scratchArea.getBoundingClientRect();
            // Asegura que las dimensiones del canvas sean consistentes con su contenedor
            scratchCanvas.width = rect.width;
            scratchCanvas.height = rect.height;

            // Cubrir el canvas con el color de "raspar"
            ctx.fillStyle = '#4A1A2C'; // Color secundario
            ctx.fillRect(0, 0, scratchCanvas.width, scratchCanvas.height);
            
            ctx.globalCompositeOperation = 'destination-out';
            ctx.strokeStyle = 'rgba(0,0,0,1)';
            ctx.lineWidth = 40; // Tamaño de la "brocha"
            ctx.lineJoin = ctx.lineCap = 'round';
            isScratching = false;
        };

        const calculateScratchedPercentage = () => {
            const imageData = ctx.getImageData(0, 0, scratchCanvas.width, scratchCanvas.height);
            const data = imageData.data;
            let totalPixels = scratchCanvas.width * scratchCanvas.height;
            let transparentPixels = 0;

            for (let i = 3; i < data.length; i += 4) {
                if (data[i] === 0) {
                    transparentPixels++;
                }
            }
            return (transparentPixels / totalPixels) * 100;
        };

        const drawScratch = (x, y) => {
            ctx.lineTo(x, y);
            ctx.stroke();
        };
        
        const scratchEnd = () => {
            if (!isScratching) return;
            isScratching = false;
            ctx.closePath();
            
            scratchPercentage = calculateScratchedPercentage();
            if (scratchPercentage >= REVEAL_THRESHOLD) {
                scratchArea.classList.add('revealed');
                // Un pequeño delay para que la transición de opacidad se vea
                setTimeout(advanceChapter, 800);
                // Detener los listeners una vez completado
                scratchCanvas.removeEventListener('mousemove', scratching);
                scratchCanvas.removeEventListener('touchmove', (e) => scratching(e, true));
            }
        };
        
        const getClientPos = (e, isTouch) => {
            let rect = scratchCanvas.getBoundingClientRect();
            let clientX, clientY;

            if (isTouch) {
                const touch = e.touches[0] || e.changedTouches[0];
                clientX = touch.clientX;
                clientY = touch.clientY;
            } else {
                clientX = e.clientX;
                clientY = e.clientY;
            }
            // Retorna coordenadas relativas al canvas
            return { x: clientX - rect.left, y: clientY - rect.top };
        };

        const scratchStart = (e, isTouch = false) => {
            if (currentStep !== 5 || scratchArea.classList.contains('revealed')) return;
            isScratching = true;
            
            const pos = getClientPos(e, isTouch);

            ctx.beginPath();
            ctx.moveTo(pos.x, pos.y);
        };

        const scratching = (e, isTouch = false) => {
            if (!isScratching) return;
            e.preventDefault();

            const pos = getClientPos(e, isTouch);
            drawScratch(pos.x, pos.y);
        };

        // Eventos para Desktop
        scratchCanvas.addEventListener('mousedown', (e) => scratchStart(e, false));
        scratchCanvas.addEventListener('mousemove', (e) => scratching(e, false));
        window.addEventListener('mouseup', scratchEnd);

        // Eventos para Mobile
        scratchCanvas.addEventListener('touchstart', (e) => scratchStart(e, true), { passive: false });
        scratchCanvas.addEventListener('touchmove', (e) => scratching(e, true), { passive: false });
        window.addEventListener('touchend', scratchEnd);
        window.addEventListener('touchcancel', scratchEnd);


        // Se asegura de que el canvas se configure correctamente cuando el paso 5 esté activo
        window.addEventListener('resize', setupCanvas);
        
        const chapter5 = document.querySelector('.chapter[data-step="5"]');
        if (chapter5) {
            new MutationObserver((mutations) => {
                mutations.forEach((mutation) => {
                    if (mutation.attributeName === 'class' && chapter5.classList.contains('active')) {
                        setupCanvas();
                    }
                });
            }).observe(chapter5, { attributes: true });
        }
    }


    // ==== CAPÍTULO 6: HEART COLLECT (RECOLECCIÓN) ====
    const hearts = document.querySelectorAll("#heartCollector .heart");
    let collectedCount = 0;
    const totalHearts = hearts.length;

    hearts.forEach(h => {
        h.addEventListener("click", () => {
            if (currentStep !== 6) return;
            
            if (h.dataset.collected === "false") {
                h.dataset.collected = "true";
                collectedCount++;
                
                if (collectedCount === totalHearts) {
                    setTimeout(advanceChapter, 300); 
                }
            }
        });
    });

    // ==== INICIALIZACIÓN Y LISTENERS GLOBALES ====
    
    // Configura todos los botones de avance simple
    setupSimpleAdvanceButtons();

    // Reinicia la página
    document.getElementById("restartBtn").addEventListener("click", () => {
        window.location.reload();
    });

    // Inicializa el progreso
    updateProgress();
    // Asegura que solo el capítulo 0 esté visible al inicio
    document.querySelector('.chapter[data-step="0"]').classList.add('active');
});