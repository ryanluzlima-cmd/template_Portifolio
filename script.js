document.addEventListener('DOMContentLoaded', () => {
    // =========================================
    // REVELAÇÃO SUAVE DE ELEMENTOS + VARREDURA DE LUZ
    // =========================================
    const elementosRevelar = Array.from(document.querySelectorAll('.reveal-text'));

    function revelarElemento(el, atraso = 0) {
        setTimeout(() => {
            el.classList.add('visivel');

            if (el.classList.contains('light-sweep')) {
                let sweepIniciado = false;

                const ativarVarredura = () => {
                    if (sweepIniciado) return;
                    sweepIniciado = true;
                    el.classList.add('varredura-ativa');
                };

                const onTransitionEnd = (e) => {
                    if (e.target === el && e.propertyName === 'opacity') {
                        ativarVarredura();
                        el.removeEventListener('transitionend', onTransitionEnd);
                    }
                };

                el.addEventListener('transitionend', onTransitionEnd);
                setTimeout(ativarVarredura, 950);
            }
        }, atraso);
    }

    if (typeof IntersectionObserver !== 'undefined') {
        const revealObserver = new IntersectionObserver(
            (entries, observer) => {
                let ordemNoLote = 0;

                entries.forEach((entry) => {
                    if (!entry.isIntersecting) return;

                    const el = entry.target;
                    observer.unobserve(el);
                    revelarElemento(el, 80 + ordemNoLote * 130);
                    ordemNoLote++;
                });
            },
            {
                threshold: 0.05,
                rootMargin: '0px'
            }
        );

        elementosRevelar.forEach((el) => revealObserver.observe(el));
    } else {
        elementosRevelar.forEach((el, index) => {
            revelarElemento(el, 100 + index * 130);
        });
    }

    // =========================================
    // MINHA TRAJETÓRIA — 4 MODOS (PADRONIZAR, SEGUIMENTO, LEQUE, DISTRIBUIR)
    // =========================================
    const lequeSection = document.querySelector('.leque-section');
    const cards = Array.from(document.querySelectorAll('.leque-card'));
    const indicadores = Array.from(document.querySelectorAll('.indicador'));
    const btnPrev = document.getElementById('btnPrev');
    const btnNext = document.getElementById('btnNext');
    const btnRecolher = document.getElementById('btnRecolher');
    const btnModoPadronizar = document.getElementById('btnModoPadronizar');
    const btnModoSeguimento = document.getElementById('btnModoSeguimento');
    const btnModoLeque = document.getElementById('btnModoLeque');
    const btnModoDistribuir = document.getElementById('btnModoDistribuir');
    const seguimentoContador = document.getElementById('seguimentoContador');
    const lequeDica = document.getElementById('lequeDica');

    if (lequeSection && cards.length > 0) {
        const totalCards = cards.length;
        const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
        const mobileQuery = window.matchMedia('(max-width: 768px)');
        const podeUsarIman = window.matchMedia('(pointer: fine)').matches;

        const MODOS_VALIDOS = ['padronizar', 'seguimento', 'leque', 'distribuir'];
        const botoesModo = {
            padronizar: btnModoPadronizar,
            seguimento: btnModoSeguimento,
            leque: btnModoLeque,
            distribuir: btnModoDistribuir
        };

        let modoAtual = 'padronizar';
        let indiceAtual = 0;
        let estaEspalhado = false;

        // -----------------------------------------
        // EFEITO MAGNÉTICO DO MODO DISTRIBUIR (MESA)
        // -----------------------------------------
        const RAIO_IMAN = 280;
        const FORCA_MAXIMA = 24;
        const SUAVIDADE_IMAN = 0.08;

        const estadoIman = cards.map(() => ({
            atualX: 0,
            atualY: 0,
            alvoX: 0,
            alvoY: 0
        }));

        let animacaoImanId = null;

        function animarIman() {
            let emMovimento = false;

            cards.forEach((card, i) => {
                const estado = estadoIman[i];
                estado.atualX += (estado.alvoX - estado.atualX) * SUAVIDADE_IMAN;
                estado.atualY += (estado.alvoY - estado.atualY) * SUAVIDADE_IMAN;

                if (Math.abs(estado.atualX) < 0.05 && estado.alvoX === 0) estado.atualX = 0;
                if (Math.abs(estado.atualY) < 0.05 && estado.alvoY === 0) estado.atualY = 0;

                if (
                    Math.abs(estado.alvoX - estado.atualX) > 0.05 ||
                    Math.abs(estado.alvoY - estado.atualY) > 0.05 ||
                    estado.atualX !== 0 ||
                    estado.atualY !== 0
                ) {
                    emMovimento = true;
                }

                card.style.translate = `${estado.atualX.toFixed(2)}px ${estado.atualY.toFixed(2)}px`;
            });

            if (emMovimento) {
                animacaoImanId = requestAnimationFrame(animarIman);
            } else {
                animacaoImanId = null;
            }
        }

        function iniciarLoopIman() {
            if (!animacaoImanId) {
                animacaoImanId = requestAnimationFrame(animarIman);
            }
        }

        function resetarIman(imediato = false) {
            if (imediato && animacaoImanId) {
                cancelAnimationFrame(animacaoImanId);
                animacaoImanId = null;
            }

            estadoIman.forEach((estado, i) => {
                estado.alvoX = 0;
                estado.alvoY = 0;
                if (imediato) {
                    estado.atualX = 0;
                    estado.atualY = 0;
                    cards[i].style.translate = '';
                }
            });

            if (!imediato) iniciarLoopIman();
        }

        if (podeUsarIman) {
            lequeSection.addEventListener('mousemove', (e) => {
                if (modoAtual !== 'distribuir' || estaEspalhado || mobileQuery.matches) return;

                cards.forEach((card, i) => {
                    const rect = card.getBoundingClientRect();
                    const estado = estadoIman[i];

                    const centroX = rect.left + rect.width / 2 - estado.atualX;
                    const centroY = rect.top + rect.height / 2 - estado.atualY;

                    const dx = e.clientX - centroX;
                    const dy = e.clientY - centroY;
                    const distancia = Math.hypot(dx, dy);

                    if (distancia < RAIO_IMAN) {
                        const fator = Math.pow(1 - distancia / RAIO_IMAN, 1.2);
                        const puxaoX = dx * 0.28 * fator;
                        const puxaoY = dy * 0.28 * fator;

                        estado.alvoX = Math.max(-FORCA_MAXIMA, Math.min(FORCA_MAXIMA, puxaoX));
                        estado.alvoY = Math.max(-FORCA_MAXIMA, Math.min(FORCA_MAXIMA, puxaoY));
                    } else {
                        estado.alvoX = 0;
                        estado.alvoY = 0;
                    }
                });

                iniciarLoopIman();
            });

            lequeSection.addEventListener('mouseleave', () => {
                if (modoAtual === 'distribuir' && !estaEspalhado) {
                    resetarIman(false);
                }
            });
        }

        // -----------------------------------------
        // UTILITÁRIOS DE CONTROLE E ACESSIBILIDADE
        // -----------------------------------------
        function formatarNumero(numero) {
            return String(numero).padStart(2, '0');
        }

        function cancelarAnimacoesCards() {
            cards.forEach((card) => {
                if (typeof card.getAnimations === 'function') {
                    card.getAnimations().forEach((anim) => anim.cancel());
                }
                const conteudo = card.querySelector('.card-conteudo');
                if (conteudo && typeof conteudo.getAnimations === 'function') {
                    conteudo.getAnimations().forEach((anim) => anim.cancel());
                }
            });
        }

        function atualizarDica() {
            if (!lequeDica) return;

            if (modoAtual === 'padronizar') {
                lequeDica.textContent = 'Clique em qualquer categoria para expandir ou recolher os detalhes';
            } else if (modoAtual === 'seguimento') {
                lequeDica.textContent = 'Use as setas laterais ou os indicadores abaixo para avançar e voltar';
            } else if (modoAtual === 'leque') {
                lequeDica.textContent = estaEspalhado
                    ? 'Navegue pelas categorias ou volte ao leque de cartas'
                    : 'Clique em qualquer carta do leque para explorar os detalhes';
            } else if (modoAtual === 'distribuir') {
                lequeDica.textContent = estaEspalhado
                    ? 'Navegue pelas categorias ou volte às cartas na mesa'
                    : 'Passe o mouse sobre a mesa e clique em qualquer carta para abrir';
            }
        }

        function atualizarTextoBotaoVoltar() {
            if (!btnRecolher) return;
            btnRecolher.textContent = modoAtual === 'distribuir'
                ? '← Voltar à mesa'
                : '← Voltar ao leque';
        }

        function sincronizarAriaPaineis() {
            cards.forEach((card, i) => {
                const trigger = card.querySelector('.card-accordion-trigger');
                const panel = card.querySelector('.card-accordion-panel');
                if (!trigger || !panel) return;

                if (modoAtual === 'padronizar') {
                    const aberta = card.classList.contains('aberta');
                    trigger.setAttribute('aria-expanded', String(aberta));
                    panel.setAttribute('aria-hidden', String(!aberta));
                } else if (modoAtual === 'seguimento' || estaEspalhado) {
                    const ativo = i === indiceAtual;
                    panel.setAttribute('aria-hidden', String(!ativo));
                } else {
                    panel.setAttribute('aria-hidden', 'true');
                }
            });
        }

        function atualizarControlesNavegacao() {
            if (modoAtual === 'seguimento' || estaEspalhado) {
                lequeSection.setAttribute('data-ativo', String(indiceAtual));
            } else {
                lequeSection.removeAttribute('data-ativo');
            }

            if (seguimentoContador) {
                seguimentoContador.textContent = `${formatarNumero(indiceAtual + 1)} / ${formatarNumero(totalCards)}`;
            }

            // No modo Seguimento, bloqueia as setas nos limites (01 e 05).
            // Nos modos Leque/Distribuir expandidos, permite rotação contínua.
            const limitarExtremos = modoAtual === 'seguimento';

            if (btnPrev) {
                const desabilitarPrev = limitarExtremos && indiceAtual === 0;
                btnPrev.disabled = desabilitarPrev;
                btnPrev.setAttribute('aria-disabled', String(desabilitarPrev));
            }

            if (btnNext) {
                const desabilitarNext = limitarExtremos && indiceAtual === totalCards - 1;
                btnNext.disabled = desabilitarNext;
                btnNext.setAttribute('aria-disabled', String(desabilitarNext));
            }

            indicadores.forEach((btn, i) => {
                const ativo = (modoAtual === 'seguimento' || estaEspalhado) && i === indiceAtual;
                btn.classList.toggle('ativo', ativo);
                if (ativo) {
                    btn.setAttribute('aria-current', 'true');
                } else {
                    btn.removeAttribute('aria-current');
                }
            });
        }

        // -----------------------------------------
        // MODO PADRONIZAR (ACORDEÃO)
        // -----------------------------------------
        function alternarCategoriaPadronizar(card) {
            const vaiAbrir = !card.classList.contains('aberta');
            card.classList.toggle('aberta', vaiAbrir);

            const trigger = card.querySelector('.card-accordion-trigger');
            const panel = card.querySelector('.card-accordion-panel');

            if (trigger) trigger.setAttribute('aria-expanded', String(vaiAbrir));
            if (panel) panel.setAttribute('aria-hidden', String(!vaiAbrir));
        }

        // -----------------------------------------
        // MODO SEGUIMENTO (CARD INDIVIDUAL)
        // -----------------------------------------
        function mostrarCardSeguimento(novoIndice, animar = true) {
            const indiceLimitado = Math.max(0, Math.min(totalCards - 1, novoIndice));
            const direcao = indiceLimitado >= indiceAtual ? 1 : -1;
            const mudou = indiceLimitado !== indiceAtual;

            cancelarAnimacoesCards();
            indiceAtual = indiceLimitado;

            cards.forEach((card, i) => {
                card.classList.toggle('ativo', i === indiceAtual);
            });

            atualizarControlesNavegacao();
            sincronizarAriaPaineis();

            const cardAtivo = cards[indiceAtual];
            if (
                animar &&
                mudou &&
                cardAtivo &&
                !reducedMotionQuery.matches &&
                typeof cardAtivo.animate === 'function'
            ) {
                cardAtivo.animate(
                    [
                        {
                            opacity: 0,
                            transform: `translate3d(${direcao * 44}px, 0, 0) scale(0.985)`
                        },
                        {
                            opacity: 1,
                            transform: 'translate3d(0, 0, 0) scale(1)'
                        }
                    ],
                    {
                        duration: 420,
                        easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
                        fill: 'none'
                    }
                );
            }
        }

        // -----------------------------------------
        // MODOS LEQUE E DISTRIBUIR (EXPANSÃO FLIP)
        // -----------------------------------------
        function mostrarCategoriaExpandida(novoIndice) {
            cancelarAnimacoesCards();
            indiceAtual = (novoIndice + totalCards) % totalCards;

            cards.forEach((card, i) => {
                card.classList.toggle('ativo', i === indiceAtual);
            });

            atualizarControlesNavegacao();
            sincronizarAriaPaineis();
        }

        function abrirCarta(indiceInicial) {
            cancelarAnimacoesCards();
            const cardClicado = cards[indiceInicial];
            if (!cardClicado) return;

            const inicio = cardClicado.getBoundingClientRect();

            estaEspalhado = true;
            resetarIman(true);
            atualizarTextoBotaoVoltar();
            lequeSection.classList.add('espalhado');
            mostrarCategoriaExpandida(indiceInicial);
            atualizarDica();

            if (reducedMotionQuery.matches || typeof cardClicado.animate !== 'function') {
                return;
            }

            const fim = cardClicado.getBoundingClientRect();
            const dx = (inicio.left + inicio.width / 2) - (fim.left + fim.width / 2);
            const dy = (inicio.top + inicio.height / 2) - (fim.top + fim.height / 2);
            const escalaX = inicio.width / fim.width;
            const escalaY = inicio.height / fim.height;

            cardClicado.animate(
                [
                    {
                        transform: `translate3d(${dx}px, ${dy}px, 0) scale(${escalaX}, ${escalaY})`,
                        opacity: 0.75
                    },
                    {
                        transform: 'translate3d(0, 0, 0) scale(1, 1)',
                        opacity: 1
                    }
                ],
                {
                    duration: 820,
                    easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
                    fill: 'none'
                }
            );

            const conteudo = cardClicado.querySelector('.card-conteudo');
            if (conteudo && typeof conteudo.animate === 'function') {
                conteudo.animate(
                    [
                        { opacity: 0, transform: 'translateY(14px)' },
                        { opacity: 1, transform: 'translateY(0)' }
                    ],
                    {
                        duration: 560,
                        delay: 220,
                        easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
                        fill: 'backwards'
                    }
                );
            }
        }

        function recolherCarta() {
            cancelarAnimacoesCards();
            estaEspalhado = false;
            lequeSection.classList.remove('espalhado');
            cards.forEach((card) => card.classList.remove('ativo'));
            atualizarControlesNavegacao();
            sincronizarAriaPaineis();
            atualizarDica();
        }

        // -----------------------------------------
        // CONTROLE DE BLOQUEIO MOBILE PARA DISTRIBUIR
        // -----------------------------------------
        function sincronizarRestricaoMobile() {
            const ehMobile = mobileQuery.matches;

            if (btnModoDistribuir) {
                btnModoDistribuir.disabled = ehMobile;
                btnModoDistribuir.setAttribute('aria-disabled', String(ehMobile));
                btnModoDistribuir.title = ehMobile
                    ? 'Modo Distribuir (mesa) disponível apenas no desktop'
                    : 'Distribuir cartas lado a lado na mesa';
            }

            if (ehMobile && modoAtual === 'distribuir') {
                definirModo('leque');
            }
        }

        // -----------------------------------------
        // ALTERNÂNCIA ENTRE OS 4 MODOS
        // -----------------------------------------
        function definirModo(novoModo) {
            if (!MODOS_VALIDOS.includes(novoModo)) return;
            if (novoModo === 'distribuir' && mobileQuery.matches) return;

            cancelarAnimacoesCards();
            resetarIman(true);
            estaEspalhado = false;
            lequeSection.classList.remove('espalhado');

            modoAtual = novoModo;

            MODOS_VALIDOS.forEach((modo) => {
                const ativo = modo === modoAtual;
                lequeSection.classList.toggle(`modo-${modo}`, ativo);

                const botao = botoesModo[modo];
                if (botao) {
                    botao.classList.toggle('ativo', ativo);
                    botao.setAttribute('aria-pressed', String(ativo));
                }
            });

            if (modoAtual === 'seguimento') {
                mostrarCardSeguimento(indiceAtual, false);
            } else {
                cards.forEach((card) => card.classList.remove('ativo'));
                atualizarTextoBotaoVoltar();
                atualizarControlesNavegacao();
                sincronizarAriaPaineis();
            }

            atualizarDica();
        }

        // Eventos dos botões de modo
        MODOS_VALIDOS.forEach((modo) => {
            const botao = botoesModo[modo];
            if (botao) {
                botao.addEventListener('click', () => definirModo(modo));
            }
        });

        // Eventos nos cards (Acordeão em Padronizar; Clique na carta em Leque e Distribuir)
        cards.forEach((card, index) => {
            const trigger = card.querySelector('.card-accordion-trigger');
            if (trigger) {
                trigger.addEventListener('click', () => {
                    if (modoAtual === 'padronizar') {
                        alternarCategoriaPadronizar(card);
                    }
                });
            }

            card.addEventListener('click', () => {
                if ((modoAtual === 'leque' || modoAtual === 'distribuir') && !estaEspalhado) {
                    abrirCarta(index);
                }
            });
        });

        // Setas de navegação
        if (btnPrev) {
            btnPrev.addEventListener('click', () => {
                if (modoAtual === 'seguimento' && indiceAtual > 0) {
                    mostrarCardSeguimento(indiceAtual - 1, true);
                } else if ((modoAtual === 'leque' || modoAtual === 'distribuir') && estaEspalhado) {
                    mostrarCategoriaExpandida(indiceAtual - 1);
                }
            });
        }

        if (btnNext) {
            btnNext.addEventListener('click', () => {
                if (modoAtual === 'seguimento' && indiceAtual < totalCards - 1) {
                    mostrarCardSeguimento(indiceAtual + 1, true);
                } else if ((modoAtual === 'leque' || modoAtual === 'distribuir') && estaEspalhado) {
                    mostrarCategoriaExpandida(indiceAtual + 1);
                }
            });
        }

        if (btnRecolher) {
            btnRecolher.addEventListener('click', recolherCarta);
        }

        // Indicadores inferiores
        indicadores.forEach((btn, index) => {
            btn.addEventListener('click', () => {
                if (modoAtual === 'seguimento') {
                    mostrarCardSeguimento(index, true);
                } else if ((modoAtual === 'leque' || modoAtual === 'distribuir') && estaEspalhado) {
                    mostrarCategoriaExpandida(index);
                }
            });
        });

        // Teclado (setas e Escape)
        document.addEventListener('keydown', (e) => {
            const tag = document.activeElement ? document.activeElement.tagName : '';
            if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

            if (modoAtual === 'seguimento') {
                if (e.key === 'ArrowRight' && indiceAtual < totalCards - 1) {
                    mostrarCardSeguimento(indiceAtual + 1, true);
                } else if (e.key === 'ArrowLeft' && indiceAtual > 0) {
                    mostrarCardSeguimento(indiceAtual - 1, true);
                }
            } else if ((modoAtual === 'leque' || modoAtual === 'distribuir') && estaEspalhado) {
                if (e.key === 'ArrowRight') mostrarCategoriaExpandida(indiceAtual + 1);
                if (e.key === 'ArrowLeft') mostrarCategoriaExpandida(indiceAtual - 1);
                if (e.key === 'Escape') recolherCarta();
            }
        });

        // Observa mudanças de tamanho entre desktop e mobile
        if (typeof mobileQuery.addEventListener === 'function') {
            mobileQuery.addEventListener('change', sincronizarRestricaoMobile);
        } else if (typeof mobileQuery.addListener === 'function') {
            mobileQuery.addListener(sincronizarRestricaoMobile);
        }

        // Inicialização
        sincronizarRestricaoMobile();
        definirModo('padronizar');
    }

    // =========================================
    // SCROLL SUAVE PARA ÂNCORAS INTERNAS
    // =========================================
    const links = document.querySelectorAll('a[href^="#"]');
    for (const link of links) {
        link.addEventListener('click', function (e) {
            e.preventDefault();
            const targetId = this.getAttribute('href').substring(1);
            const targetElement = document.getElementById(targetId);

            if (targetElement) {
                targetElement.scrollIntoView({
                    behavior: 'smooth'
                });
            }
        });
    }

    initEmeraldCyberWaves();

    initEmeraldMolecularFooter();
});

function initEmeraldCyberWaves() {
    const container = document.getElementById('mainContent');
    const canvas = document.getElementById('cyberWavesCanvas');
    if (!container || !canvas) return;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const CORES = {
        petroleo: '22, 76, 66',    // #164C42
        profundo: '44, 125, 103',  // #2C7D67
        medio: '58, 166, 137',     // #3AA689
        turquesa: '72, 207, 171',  // #48CFAB
        menta: '85, 242, 201'      // #55F2C9
    };

    const TWO_PI = Math.PI * 2;
    const VEL_ONDA_1 = TWO_PI / 48;
    const VEL_ONDA_2 = TWO_PI / 56;
    const VEL_ONDA_3 = TWO_PI / 42;

    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let prefersReducedMotion = reducedMotionQuery.matches;

    const glowSprite = document.createElement('canvas');
    glowSprite.width = 40;
    glowSprite.height = 40;
    const gCtx = glowSprite.getContext('2d');
    const glowGrad = gCtx.createRadialGradient(20, 20, 0, 20, 20, 20);
    glowGrad.addColorStop(0, 'rgba(85, 242, 201, 0.95)');
    glowGrad.addColorStop(0.28, 'rgba(72, 207, 171, 0.45)');
    glowGrad.addColorStop(0.65, 'rgba(44, 125, 103, 0.12)');
    glowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    gCtx.fillStyle = glowGrad;
    gCtx.fillRect(0, 0, 40, 40);

    let width = 0;
    let height = 0;
    let dpr = 1;
    let targetWidth = 0;
    let targetHeight = 0;
    let needsResize = true;

    let cols = 0;
    let rows = 0;
    let points = [];
    let isMobile = false;

    let elapsedTime = 10;
    let lastTimestamp = 0;
    let rafId = null;
    let isPageVisible = !document.hidden;
    let isInViewport = true;

    function medirContainer() {
        const rect = container.getBoundingClientRect();
        const w = Math.max(1, Math.round(rect.width));
        const h = Math.max(1, Math.round(rect.height));

        if (Math.abs(w - targetWidth) >= 2 || Math.abs(h - targetHeight) >= 2) {
            targetWidth = w;
            targetHeight = h;
            needsResize = true;

            if (prefersReducedMotion) {
                aplicarResize();
                renderizarFrame(elapsedTime);
            }
        }
    }

    function aplicarResize() {
        width = targetWidth;
        height = targetHeight;
        isMobile = width < 768;

        const maxDpr = isMobile ? 1.5 : 2;
        dpr = Math.min(window.devicePixelRatio || 1, maxDpr);

        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        construirGrade();
        needsResize = false;
    }

    function construirGrade() {
        const espacamento = width < 640 ? 82 : width < 1024 ? 66 : 56;
        const overscanX = espacamento * 1.4;
        const overscanY = espacamento * 1.4;

        cols = Math.max(7, Math.ceil((width + overscanX * 2) / espacamento) + 1);
        rows = Math.max(8, Math.ceil((height + overscanY * 2) / espacamento) + 1);

        const stepX = (width + overscanX * 2) / (cols - 1);
        const stepY = (height + overscanY * 2) / (rows - 1);

        points = new Array(cols * rows);

        for (let r = 0; r < rows; r++) {
            const baseY = -overscanY + r * stepY;
            const ny = r / (rows - 1);

            for (let c = 0; c < cols; c++) {
                const baseX = -overscanX + c * stepX;
                const nx = c / (cols - 1);

                points[r * cols + c] = {
                    baseX,
                    baseY,
                    nx,
                    ny,
                    x: baseX,
                    y: baseY,
                    z: 0,
                    peak: 0.5,
                    slope: 0
                };
            }
        }
    }

    function atualizarOndas(t) {
        const amplitude = isMobile ? 24 : 36;
        const halfW = width * 0.5;
        const p1 = t * VEL_ONDA_1;
        const p2 = t * VEL_ONDA_2;
        const p3 = t * VEL_ONDA_3;

        for (let i = 0; i < points.length; i++) {
            const pt = points[i];

            const w1 = Math.sin(pt.nx * 5.2 - p1 + pt.ny * 1.35) * 0.46;
            const w2 = Math.cos(pt.nx * 3.1 + pt.ny * 4.8 + p2) * 0.34;
            const w3 = Math.sin(pt.nx * 6.4 - pt.ny * 3.3 - p3) * 0.20;

            const h = w1 + w2 + w3;
            const z = h * amplitude;
            const peak = Math.max(0, Math.min(1, (h + 1) * 0.5));

            const perspectiva = 1 + z * 0.0016;
            const derivaX = Math.sin(pt.ny * 2.8 + p2) * (isMobile ? 4 : 7);

            pt.z = z;
            pt.peak = peak;
            pt.slope = w1 - w2;
            pt.x = halfW + (pt.baseX - halfW) * perspectiva + derivaX;
            pt.y = pt.baseY - z * 0.9;
        }
    }

    function desenharSuperficie() {
        ctx.clearRect(0, 0, width, height);

        const facetPaths = [new Path2D(), new Path2D(), new Path2D(), new Path2D()];
        const edgePaths = [new Path2D(), new Path2D(), new Path2D(), new Path2D()];

        for (let r = 0; r < rows - 1; r++) {
            const rowOffset = r * cols;
            const nextRowOffset = (r + 1) * cols;

            for (let c = 0; c < cols - 1; c++) {
                const p00 = points[rowOffset + c];
                const p10 = points[rowOffset + c + 1];
                const p01 = points[nextRowOffset + c];
                const p11 = points[nextRowOffset + c + 1];

                const avg1 = (p00.peak + p10.peak + p11.peak) / 3;
                const luz1 = Math.max(0, Math.min(1, avg1 + (p00.z - p11.z) * 0.004));
                const tierF1 = luz1 > 0.72 ? 3 : luz1 > 0.54 ? 2 : luz1 > 0.36 ? 1 : 0;

                const fp1 = facetPaths[tierF1];
                fp1.moveTo(p00.x, p00.y);
                fp1.lineTo(p10.x, p10.y);
                fp1.lineTo(p11.x, p11.y);
                fp1.closePath();

                const avg2 = (p00.peak + p11.peak + p01.peak) / 3;
                const luz2 = Math.max(0, Math.min(1, avg2 + (p01.z - p10.z) * 0.004));
                const tierF2 = luz2 > 0.72 ? 3 : luz2 > 0.54 ? 2 : luz2 > 0.36 ? 1 : 0;

                const fp2 = facetPaths[tierF2];
                fp2.moveTo(p00.x, p00.y);
                fp2.lineTo(p11.x, p11.y);
                fp2.lineTo(p01.x, p01.y);
                fp2.closePath();

                const tierE = avg1 > 0.74 ? 3 : avg1 > 0.55 ? 2 : avg1 > 0.35 ? 1 : 0;
                const ep = edgePaths[tierE];
                ep.moveTo(p00.x, p00.y);
                ep.lineTo(p10.x, p10.y);
                ep.moveTo(p00.x, p00.y);
                ep.lineTo(p01.x, p01.y);
                ep.moveTo(p00.x, p00.y);
                ep.lineTo(p11.x, p11.y);
            }
        }

        const facetStyles = [
            `rgba(${CORES.petroleo}, 0.045)`,
            `rgba(${CORES.profundo}, 0.065)`,
            `rgba(${CORES.medio}, 0.085)`,
            `rgba(${CORES.turquesa}, 0.115)`
        ];

        for (let i = 0; i < 4; i++) {
            ctx.fillStyle = facetStyles[i];
            ctx.fill(facetPaths[i]);
        }

        const edgeStyles = [
            `rgba(${CORES.petroleo}, 0.24)`,
            `rgba(${CORES.profundo}, 0.26)`,
            `rgba(${CORES.medio}, 0.30)`,
            `rgba(${CORES.turquesa}, 0.38)`
        ];

        ctx.lineWidth = isMobile ? 0.65 : 0.8;
        for (let i = 0; i < 4; i++) {
            ctx.strokeStyle = edgeStyles[i];
            ctx.stroke(edgePaths[i]);
        }

        const triPaths = [new Path2D(), new Path2D(), new Path2D(), new Path2D()];

        for (let i = 0; i < points.length; i++) {
            const pt = points[i];

            if (pt.x < -30 || pt.x > width + 30 || pt.y < -30 || pt.y > height + 30) continue;

            const size = (isMobile ? 1.8 : 2.1) + pt.peak * (isMobile ? 1.6 : 2.2);
            const ang = pt.slope * 0.75;
            const cosA = Math.cos(ang);
            const sinA = Math.sin(ang);

            const x1 = pt.x + sinA * size;
            const y1 = pt.y - cosA * size;
            const x2 = pt.x + (-0.866 * cosA - 0.5 * sinA) * size;
            const y2 = pt.y + (-0.866 * sinA + 0.5 * cosA) * size;
            const x3 = pt.x + (0.866 * cosA - 0.5 * sinA) * size;
            const y3 = pt.y + (0.866 * sinA + 0.5 * cosA) * size;

            const tierT = pt.peak > 0.75 ? 3 : pt.peak > 0.56 ? 2 : pt.peak > 0.36 ? 1 : 0;
            const tp = triPaths[tierT];
            tp.moveTo(x1, y1);
            tp.lineTo(x2, y2);
            tp.lineTo(x3, y3);
            tp.closePath();

            if (pt.peak > 0.70) {
                const intensidade = (pt.peak - 0.70) / 0.30;
                const haloRaio = (isMobile ? 9 : 13) + intensidade * (isMobile ? 6 : 9);

                ctx.globalAlpha = intensidade * (isMobile ? 0.55 : 0.72);
                ctx.drawImage(
                    glowSprite,
                    pt.x - haloRaio,
                    pt.y - haloRaio,
                    haloRaio * 2,
                    haloRaio * 2
                );
                ctx.globalAlpha = 1;
            }
        }

        const triStyles = [
            `rgba(${CORES.profundo}, 0.42)`,
            `rgba(${CORES.medio}, 0.58)`,
            `rgba(${CORES.turquesa}, 0.74)`,
            `rgba(${CORES.menta}, 0.92)`
        ];

        for (let i = 0; i < 4; i++) {
            ctx.fillStyle = triStyles[i];
            ctx.fill(triPaths[i]);
        }

        const fadeAltura = Math.min(110, height * 0.14);

        const gradTopo = ctx.createLinearGradient(0, 0, 0, fadeAltura);
        gradTopo.addColorStop(0, 'rgba(0, 0, 0, 0.92)');
        gradTopo.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = gradTopo;
        ctx.fillRect(0, 0, width, fadeAltura);

        const gradBase = ctx.createLinearGradient(0, height - fadeAltura, 0, height);
        gradBase.addColorStop(0, 'rgba(0, 0, 0, 0)');
        gradBase.addColorStop(1, 'rgba(0, 0, 0, 0.95)');
        ctx.fillStyle = gradBase;
        ctx.fillRect(0, height - fadeAltura, width, fadeAltura);
    }

    function renderizarFrame(t) {
        if (needsResize) {
            aplicarResize();
        }
        atualizarOndas(t);
        desenharSuperficie();
    }

    function loop(timestamp) {
        if (!isPageVisible || !isInViewport || prefersReducedMotion) {
            rafId = null;
            return;
        }

        if (!lastTimestamp) {
            lastTimestamp = timestamp;
        }

        const dt = Math.min((timestamp - lastTimestamp) / 1000, 0.1);
        lastTimestamp = timestamp;
        elapsedTime += dt;

        renderizarFrame(elapsedTime);
        rafId = requestAnimationFrame(loop);
    }

    function iniciarAnimacao() {
        if (prefersReducedMotion) {
            renderizarFrame(elapsedTime);
            return;
        }

        if (!rafId && isPageVisible && isInViewport) {
            lastTimestamp = 0;
            rafId = requestAnimationFrame(loop);
        }
    }

    function pausarAnimacao() {
        if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = null;
        }
        lastTimestamp = 0;
    }

    if (typeof ResizeObserver !== 'undefined') {
        const resizeObserver = new ResizeObserver(() => {
            medirContainer();
        });
        resizeObserver.observe(container);
    } else {
        window.addEventListener('resize', medirContainer, { passive: true });
    }

    document.addEventListener('visibilitychange', () => {
        isPageVisible = !document.hidden;
        if (isPageVisible) {
            iniciarAnimacao();
        } else {
            pausarAnimacao();
        }
    });

    if (typeof IntersectionObserver !== 'undefined') {
        const intersectionObserver = new IntersectionObserver(
            (entries) => {
                isInViewport = entries[0].isIntersecting;
                if (isInViewport) {
                    iniciarAnimacao();
                } else {
                    pausarAnimacao();
                }
            },
            { threshold: 0 }
        );
        intersectionObserver.observe(container);
    }

    const onMotionChange = (e) => {
        prefersReducedMotion = e.matches;
        if (prefersReducedMotion) {
            pausarAnimacao();
            renderizarFrame(elapsedTime);
        } else {
            iniciarAnimacao();
        }
    };

    if (typeof reducedMotionQuery.addEventListener === 'function') {
        reducedMotionQuery.addEventListener('change', onMotionChange);
    } else if (typeof reducedMotionQuery.addListener === 'function') {
        reducedMotionQuery.addListener(onMotionChange);
    }

    medirContainer();
    iniciarAnimacao();
}

function initEmeraldMolecularFooter() {
    const footer = document.getElementById('contato');
    const canvas = document.getElementById('footerMolecularCanvas');
    if (!footer || !canvas) return;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const PALETA = {
        menta: '85, 242, 201',     // #55F2C9
        turquesa: '72, 207, 171',  // #48CFAB
        medio: '58, 166, 137',     // #3AA689
        profundo: '44, 125, 103',  // #2C7D67
        petroleo: '22, 76, 66',    // #164C42
        gelo: '242, 245, 244'      // #F2F5F4
    };

    const TWO_PI = Math.PI * 2;
    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let prefersReducedMotion = reducedMotionQuery.matches;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let isMobile = false;

    let hexagons = [];
    let particles = [];
    let circuitTraces = [];

    let elapsedTime = 0;
    let lastTimestamp = 0;
    let rafId = null;
    let isPageVisible = !document.hidden;
    let isInViewport = true;

    function randomBetween(min, max) {
        return min + Math.random() * (max - min);
    }

    function gerarPosicaoOrganica(radius) {
        const margin = radius + 12;
        const zona = Math.random();
        let x, y;

        if (zona < 0.36) {
            x = randomBetween(margin, Math.max(margin + 10, width * 0.30));
            y = randomBetween(margin, Math.max(margin + 10, height - margin));
        } else if (zona < 0.72) {
            x = randomBetween(Math.min(width - margin - 10, width * 0.70), width - margin);
            y = randomBetween(margin, Math.max(margin + 10, height - margin));
        } else if (zona < 0.86) {
            x = randomBetween(margin, Math.max(margin + 10, width - margin));
            y = randomBetween(margin, Math.max(margin + 10, height * 0.28));
        } else {
            x = randomBetween(margin, Math.max(margin + 10, width - margin));
            y = randomBetween(Math.min(height - margin - 10, height * 0.72), height - margin);
        }

        return { x, y };
    }

    function fatorVisibilidadeCentro(x, y) {
        const dx = (x - width * 0.5) / (width * 0.34);
        const dy = (y - height * 0.5) / (height * 0.38);
        const dist = Math.hypot(dx, dy);
        if (dist >= 1.15) return 1;
        if (dist <= 0.35) return 0.24;
        const t = (dist - 0.35) / 0.80;
        return 0.24 + t * 0.76;
    }

    function criarElementos() {
        hexagons = [];
        particles = [];
        circuitTraces = [];

        const hexCount = width < 640 ? 11 : width < 1024 ? 17 : 24;
        const particleCount = width < 640 ? 18 : width < 1024 ? 28 : 40;
        const traceCount = width < 640 ? 4 : width < 1024 ? 7 : 10;

        for (let i = 0; i < hexCount; i++) {
            const roll = Math.random();
            let type;
            if (roll < 0.50) {
                type = 'hollow';
            } else if (roll < 0.82) {
                type = 'filled';
            } else {
                type = 'highlight';
            }

            const baseRadius = isMobile
                ? randomBetween(11, 24)
                : randomBetween(13, 34);

            let pos = gerarPosicaoOrganica(baseRadius);
            for (let attempt = 0; attempt < 10; attempt++) {
                let overlapped = false;
                for (let j = 0; j < hexagons.length; j++) {
                    const other = hexagons[j];
                    const minDist = (baseRadius + other.baseRadius) * 1.15;
                    if (Math.hypot(pos.x - other.x, pos.y - other.y) < minDist) {
                        overlapped = true;
                        break;
                    }
                }
                if (!overlapped) break;
                pos = gerarPosicaoOrganica(baseRadius);
            }

            const speed = randomBetween(5, 16) * (type === 'filled' ? 0.78 : 1);
            const angle = randomBetween(0, TWO_PI);

            hexagons.push({
                type,
                x: pos.x,
                y: pos.y,
                baseRadius,
                radius: baseRadius,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                speed,
                dirAngle: angle,
                wanderSpeed: randomBetween(0.12, 0.34),
                wanderPhase: randomBetween(0, TWO_PI),
                rotation: randomBetween(0, TWO_PI),
                rotSpeed: randomBetween(-0.14, 0.14),
                lineWidth: type === 'highlight'
                    ? randomBetween(1.2, 1.8)
                    : randomBetween(0.8, 1.45),
                baseAlpha: type === 'filled'
                    ? randomBetween(0.20, 0.42)
                    : type === 'highlight'
                        ? randomBetween(0.55, 0.82)
                        : randomBetween(0.28, 0.58),
                pulseSpeed: randomBetween(0.45, 1.1),
                pulsePhase: randomBetween(0, TWO_PI),
                scaleAmp: randomBetween(0.02, 0.06),
                strokeColor: type === 'highlight'
                    ? PALETA.menta
                    : Math.random() < 0.5 ? PALETA.profundo : PALETA.turquesa,
                fillColor: Math.random() < 0.65 ? PALETA.petroleo : PALETA.medio,
                hasInnerHex: type !== 'filled' && Math.random() < 0.28
            });
        }

        for (let i = 0; i < particleCount; i++) {
            const pAngle = randomBetween(0, TWO_PI);
            const pSpeed = randomBetween(4, 14);
            const isAccent = Math.random() < 0.22;
            const isIce = !isAccent && Math.random() < 0.14;

            particles.push({
                x: randomBetween(8, Math.max(10, width - 8)),
                y: randomBetween(8, Math.max(10, height - 8)),
                vx: Math.cos(pAngle) * pSpeed,
                vy: Math.sin(pAngle) * pSpeed,
                radius: isAccent ? randomBetween(1.6, 2.6) : randomBetween(1.0, 2.0),
                color: isAccent ? PALETA.menta : isIce ? PALETA.gelo : PALETA.turquesa,
                baseAlpha: isAccent ? randomBetween(0.45, 0.85) : randomBetween(0.22, 0.52),
                pulseSpeed: randomBetween(0.6, 1.6),
                pulsePhase: randomBetween(0, TWO_PI),
                glow: isAccent
            });
        }

        for (let i = 0; i < traceCount; i++) {
            const pos = gerarPosicaoOrganica(28);
            const seg1 = randomBetween(18, 42);
            const seg2 = randomBetween(14, 34);
            const bendDir = Math.random() < 0.5 ? 1 : -1;
            const baseAngle = (Math.floor(Math.random() * 6) * Math.PI) / 3;
            const moveAngle = randomBetween(0, TWO_PI);
            const moveSpeed = randomBetween(3, 8);

            circuitTraces.push({
                x: pos.x,
                y: pos.y,
                vx: Math.cos(moveAngle) * moveSpeed,
                vy: Math.sin(moveAngle) * moveSpeed,
                seg1,
                seg2,
                angle: baseAngle,
                bendAngle: baseAngle + (Math.PI / 3) * bendDir,
                alpha: randomBetween(0.16, 0.34),
                color: Math.random() < 0.35 ? PALETA.turquesa : PALETA.profundo,
                pulsePhase: randomBetween(0, TWO_PI)
            });
        }
    }

    function aplicarResize() {
        const rect = footer.getBoundingClientRect();
        const w = Math.max(1, Math.round(rect.width));
        const h = Math.max(1, Math.round(rect.height));

        if (Math.abs(w - width) < 2 && Math.abs(h - height) < 2) return;

        width = w;
        height = h;
        isMobile = width < 768;
        dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);

        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        criarElementos();
        if (prefersReducedMotion) {
            renderizar(elapsedTime);
        }
    }

    function atualizarElementos(dt, t) {
        for (let i = 0; i < hexagons.length; i++) {
            const h = hexagons[i];

            h.dirAngle += Math.sin(t * h.wanderSpeed + h.wanderPhase) * 0.22 * dt;
            const targetVx = Math.cos(h.dirAngle) * h.speed;
            const targetVy = Math.sin(h.dirAngle) * h.speed;

            h.vx += (targetVx - h.vx) * Math.min(1, dt * 1.5);
            h.vy += (targetVy - h.vy) * Math.min(1, dt * 1.5);

            for (let j = i + 1; j < hexagons.length; j++) {
                const other = hexagons[j];
                const dx = h.x - other.x;
                const dy = h.y - other.y;
                const dist = Math.hypot(dx, dy);
                const minDist = (h.baseRadius + other.baseRadius) * 1.18;

                if (dist > 0.001 && dist < minDist) {
                    const force = ((minDist - dist) / minDist) * 14 * dt;
                    const nx = dx / dist;
                    const ny = dy / dist;

                    h.vx += nx * force;
                    h.vy += ny * force;
                    other.vx -= nx * force;
                    other.vy -= ny * force;
                }
            }

            const curSpeed = Math.hypot(h.vx, h.vy);
            const maxSpeed = h.speed * 1.35;
            if (curSpeed > maxSpeed) {
                h.vx = (h.vx / curSpeed) * maxSpeed;
                h.vy = (h.vy / curSpeed) * maxSpeed;
            }

            h.x += h.vx * dt;
            h.y += h.vy * dt;
            h.rotation += h.rotSpeed * dt;
            h.radius = h.baseRadius * (1 + Math.sin(t * h.pulseSpeed + h.pulsePhase) * h.scaleAmp);

            const pad = h.baseRadius + 10;
            if (h.x < pad) {
                h.x = pad;
                h.vx = Math.abs(h.vx);
                h.dirAngle = Math.atan2(h.vy, h.vx);
            } else if (h.x > width - pad) {
                h.x = width - pad;
                h.vx = -Math.abs(h.vx);
                h.dirAngle = Math.atan2(h.vy, h.vx);
            }

            if (h.y < pad) {
                h.y = pad;
                h.vy = Math.abs(h.vy);
                h.dirAngle = Math.atan2(h.vy, h.vx);
            } else if (h.y > height - pad) {
                h.y = height - pad;
                h.vy = -Math.abs(h.vy);
                h.dirAngle = Math.atan2(h.vy, h.vx);
            }
        }

        for (let i = 0; i < particles.length; i++) {
            const p = particles[i];
            p.x += p.vx * dt;
            p.y += p.vy * dt;

            if (p.x < -8) p.x = width + 8;
            if (p.x > width + 8) p.x = -8;
            if (p.y < -8) p.y = height + 8;
            if (p.y > height + 8) p.y = -8;
        }

        for (let i = 0; i < circuitTraces.length; i++) {
            const tr = circuitTraces[i];
            tr.x += tr.vx * dt;
            tr.y += tr.vy * dt;

            const margin = 50;
            if (tr.x < -margin) tr.x = width + margin;
            if (tr.x > width + margin) tr.x = -margin;
            if (tr.y < -margin) tr.y = height + margin;
            if (tr.y > height + margin) tr.y = -margin;
        }
    }

    function tracarCaminhoHexagono(cx, cy, radius, rotation) {
        ctx.beginPath();
        for (let s = 0; s < 6; s++) {
            const ang = rotation + (s * Math.PI) / 3;
            const px = cx + Math.cos(ang) * radius;
            const py = cy + Math.sin(ang) * radius;
            if (s === 0) {
                ctx.moveTo(px, py);
            } else {
                ctx.lineTo(px, py);
            }
        }
        ctx.closePath();
    }

    function desenharConexoes() {
        const maxDist = isMobile ? 120 : 165;

        for (let i = 0; i < hexagons.length; i++) {
            const a = hexagons[i];
            let conexoesAtuais = 0;

            for (let j = i + 1; j < hexagons.length; j++) {
                if (conexoesAtuais >= 2) break;
                const b = hexagons[j];
                const dx = b.x - a.x;
                const dy = b.y - a.y;
                const dist = Math.hypot(dx, dy);

                if (dist > (a.radius + b.radius) * 0.9 && dist < maxDist) {
                    const fade = 1 - dist / maxDist;
                    const midVis = fatorVisibilidadeCentro((a.x + b.x) * 0.5, (a.y + b.y) * 0.5);
                    const alpha = fade * 0.30 * midVis;

                    if (alpha < 0.02) continue;

                    const isHighlightLink = a.type === 'highlight' || b.type === 'highlight';
                    ctx.strokeStyle = isHighlightLink
                        ? `rgba(${PALETA.turquesa}, ${(alpha * 1.15).toFixed(3)})`
                        : `rgba(${PALETA.profundo}, ${alpha.toFixed(3)})`;
                    ctx.lineWidth = isHighlightLink ? 1.0 : 0.75;

                    ctx.beginPath();
                    ctx.moveTo(a.x, a.y);
                    ctx.lineTo(b.x, b.y);
                    ctx.stroke();

                    if (fade > 0.45 && (i + j) % 3 === 0) {
                        const mx = (a.x + b.x) * 0.5;
                        const my = (a.y + b.y) * 0.5;
                        ctx.fillStyle = `rgba(${PALETA.menta}, ${(alpha * 1.8).toFixed(3)})`;
                        ctx.beginPath();
                        ctx.arc(mx, my, 1.5, 0, TWO_PI);
                        ctx.fill();
                    }

                    conexoesAtuais++;
                }
            }
        }
    }

    function desenharCircuitos(t) {
        for (let i = 0; i < circuitTraces.length; i++) {
            const tr = circuitTraces[i];
            const vis = fatorVisibilidadeCentro(tr.x, tr.y);
            const pulse = 0.8 + 0.2 * Math.sin(t * 0.9 + tr.pulsePhase);
            const alpha = tr.alpha * vis * pulse;

            if (alpha < 0.02) continue;

            const x1 = tr.x + Math.cos(tr.angle) * tr.seg1;
            const y1 = tr.y + Math.sin(tr.angle) * tr.seg1;
            const x2 = x1 + Math.cos(tr.bendAngle) * tr.seg2;
            const y2 = y1 + Math.sin(tr.bendAngle) * tr.seg2;

            ctx.strokeStyle = `rgba(${tr.color}, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 0.9;
            ctx.beginPath();
            ctx.moveTo(tr.x, tr.y);
            ctx.lineTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();

            ctx.fillStyle = `rgba(${PALETA.menta}, ${(alpha * 1.45).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(tr.x, tr.y, 1.6, 0, TWO_PI);
            ctx.arc(x2, y2, 1.6, 0, TWO_PI);
            ctx.fill();
        }
    }

    function desenharHexagonos(t) {
        for (let i = 0; i < hexagons.length; i++) {
            const h = hexagons[i];
            const vis = fatorVisibilidadeCentro(h.x, h.y);
            const pulse = 0.85 + 0.15 * Math.sin(t * h.pulseSpeed + h.pulsePhase);
            const alpha = h.baseAlpha * vis * pulse;

            if (alpha < 0.02) continue;

            ctx.save();
            tracarCaminhoHexagono(h.x, h.y, h.radius, h.rotation);

            if (h.type === 'filled') {
                ctx.fillStyle = `rgba(${h.fillColor}, ${(alpha * 0.72).toFixed(3)})`;
                ctx.fill();
                ctx.strokeStyle = `rgba(${PALETA.profundo}, ${(alpha * 0.95).toFixed(3)})`;
                ctx.lineWidth = h.lineWidth;
                ctx.stroke();
            } else if (h.type === 'highlight') {
                ctx.shadowColor = `rgba(${PALETA.menta}, ${(alpha * 0.65).toFixed(3)})`;
                ctx.shadowBlur = isMobile ? 8 : 12;
                ctx.strokeStyle = `rgba(${PALETA.menta}, ${alpha.toFixed(3)})`;
                ctx.lineWidth = h.lineWidth;
                ctx.stroke();

                ctx.shadowBlur = 0;
                ctx.fillStyle = `rgba(${PALETA.gelo}, ${(alpha * 0.55).toFixed(3)})`;
                ctx.beginPath();
                ctx.arc(h.x, h.y, 1.5, 0, TWO_PI);
                ctx.fill();
            } else {
                ctx.strokeStyle = `rgba(${h.strokeColor}, ${alpha.toFixed(3)})`;
                ctx.lineWidth = h.lineWidth;
                ctx.stroke();
            }

            if (h.hasInnerHex) {
                ctx.shadowBlur = 0;
                tracarCaminhoHexagono(h.x, h.y, h.radius * 0.54, h.rotation);
                ctx.strokeStyle = `rgba(${h.strokeColor}, ${(alpha * 0.45).toFixed(3)})`;
                ctx.lineWidth = 0.7;
                ctx.stroke();
            }

            ctx.restore();
        }
    }

    function desenharParticulas(t) {
        for (let i = 0; i < particles.length; i++) {
            const p = particles[i];
            const vis = fatorVisibilidadeCentro(p.x, p.y);
            const pulse = 0.65 + 0.35 * Math.sin(t * p.pulseSpeed + p.pulsePhase);
            const alpha = p.baseAlpha * vis * pulse;

            if (alpha < 0.02) continue;

            ctx.save();
            if (p.glow) {
                ctx.shadowColor = `rgba(${PALETA.menta}, ${(alpha * 0.7).toFixed(3)})`;
                ctx.shadowBlur = 6;
            }
            ctx.fillStyle = `rgba(${p.color}, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.radius, 0, TWO_PI);
            ctx.fill();
            ctx.restore();
        }
    }

    function renderizar(t) {
        ctx.clearRect(0, 0, width, height);
        desenharConexoes();
        desenharCircuitos(t);
        desenharHexagonos(t);
        desenharParticulas(t);
    }

    function loop(timestamp) {
        if (!isPageVisible || !isInViewport || prefersReducedMotion) {
            rafId = null;
            return;
        }

        if (!lastTimestamp) {
            lastTimestamp = timestamp;
        }

        const dt = Math.min((timestamp - lastTimestamp) / 1000, 0.1);
        lastTimestamp = timestamp;
        elapsedTime += dt;

        atualizarElementos(dt, elapsedTime);
        renderizar(elapsedTime);

        rafId = requestAnimationFrame(loop);
    }

    function iniciarAnimacao() {
        if (prefersReducedMotion) {
            renderizar(elapsedTime);
            return;
        }

        if (!rafId && isPageVisible && isInViewport) {
            lastTimestamp = 0;
            rafId = requestAnimationFrame(loop);
        }
    }

    function pausarAnimacao() {
        if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = null;
        }
        lastTimestamp = 0;
    }

    if (typeof ResizeObserver !== 'undefined') {
        const resizeObserver = new ResizeObserver(() => {
            aplicarResize();
        });
        resizeObserver.observe(footer);
    } else {
        window.addEventListener('resize', aplicarResize, { passive: true });
    }

    document.addEventListener('visibilitychange', () => {
        isPageVisible = !document.hidden;
        if (isPageVisible) {
            iniciarAnimacao();
        } else {
            pausarAnimacao();
        }
    });

    if (typeof IntersectionObserver !== 'undefined') {
        const intersectionObserver = new IntersectionObserver(
            (entries) => {
                isInViewport = entries[0].isIntersecting;
                if (isInViewport) {
                    iniciarAnimacao();
                } else {
                    pausarAnimacao();
                }
            },
            { threshold: 0 }
        );
        intersectionObserver.observe(footer);
    }

    const onMotionChange = (e) => {
        prefersReducedMotion = e.matches;
        if (prefersReducedMotion) {
            pausarAnimacao();
            renderizar(elapsedTime);
        } else {
            iniciarAnimacao();
        }
    };

    if (typeof reducedMotionQuery.addEventListener === 'function') {
        reducedMotionQuery.addEventListener('change', onMotionChange);
    } else if (typeof reducedMotionQuery.addListener === 'function') {
        reducedMotionQuery.addListener(onMotionChange);
    }

    aplicarResize();
    iniciarAnimacao();
}
