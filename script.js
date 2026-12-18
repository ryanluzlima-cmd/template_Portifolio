document.addEventListener('DOMContentLoaded', () => {

    const caracteres = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789@#$%&*<>/{}[]';
    const elementosDecifrar = document.querySelectorAll('[data-decrypt]');

    function decifrarTexto(elemento, atraso = 0) {
        const textoFinal = elemento.getAttribute('data-decrypt');
        const passo = Math.max(0.35, textoFinal.length / 32);

        setTimeout(() => {
            let iteracao = 0;
            elemento.classList.add('decifrando');

            const intervalo = setInterval(() => {
                elemento.textContent = textoFinal
                    .split('')
                    .map((char, index) => {
                        if (char === ' ') return ' ';
                        if (index < iteracao) return textoFinal[index];
                        return caracteres[Math.floor(Math.random() * caracteres.length)];
                    })
                    .join('');

                if (iteracao >= textoFinal.length) {
                    clearInterval(intervalo);
                    elemento.textContent = textoFinal;
                    elemento.classList.remove('decifrando');
                }

                iteracao += passo;
            }, 30);
        }, atraso);
    }

    elementosDecifrar.forEach((el, index) => {
        decifrarTexto(el, index * 350);
    });

    const lequeSection = document.querySelector('.leque-section');
    const cards = Array.from(document.querySelectorAll('.leque-card'));
    const indicadores = Array.from(document.querySelectorAll('.indicador'));
    const btnPrev = document.getElementById('btnPrev');
    const btnNext = document.getElementById('btnNext');
    const btnRecolher = document.getElementById('btnRecolher');
    const toggleMesa = document.getElementById('toggleMesa');
    const toggleTexto = toggleMesa.querySelector('.toggle-texto');

    let indiceAtual = 0;
    let estaEspalhado = false;
    let estaNaMesa = false;

    const podeUsarIman = window.matchMedia('(pointer: fine)').matches;
    const RAIO_IMAN = 280;       // alcance da atração magnética em px
    const FORCA_MAXIMA = 24;     // deslocamento máximo em px
    const SUAVIDADE_IMAN = 0.08; // menor = mais fluido e suave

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
        estadoIman.forEach((estado, i) => {
            estado.alvoX = 0;
            estado.alvoY = 0;
            if (imediato) {
                estado.atualX = 0;
                estado.atualY = 0;
                cards[i].style.translate = '0px 0px';
            }
        });
        if (!imediato) iniciarLoopIman();
    }

    if (podeUsarIman) {
        lequeSection.addEventListener('mousemove', (e) => {
            if (!estaNaMesa || estaEspalhado) return;

            cards.forEach((card, i) => {
                const rect = card.getBoundingClientRect();
                const estado = estadoIman[i];

                // Centro original do card sem o deslocamento atual do imã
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

        lequeSection.addEventListener('mouseleave', () => resetarIman(false));
    }

    function cancelarAnimacoesCards() {
        cards.forEach((card) => {
            card.getAnimations().forEach((anim) => anim.cancel());
            const conteudo = card.querySelector('.card-conteudo');
            if (conteudo) {
                conteudo.getAnimations().forEach((anim) => anim.cancel());
            }
        });
    }

    function atualizarTextoBotaoVoltar() {
        btnRecolher.textContent = estaNaMesa ? '← Voltar à mesa' : '← Voltar ao leque';
    }

    function alternarModoMesa() {
        estaNaMesa = !estaNaMesa;
        lequeSection.classList.toggle('modo-mesa', estaNaMesa);
        toggleMesa.setAttribute('aria-checked', String(estaNaMesa));
        toggleTexto.textContent = estaNaMesa ? 'Agrupar' : 'Distribuir';
        atualizarTextoBotaoVoltar();

        if (!estaNaMesa) {
            resetarIman(false);
        }
    }

    function mostrarCategoria(novoIndice) {
        cancelarAnimacoesCards();
        indiceAtual = (novoIndice + cards.length) % cards.length;

        cards.forEach((card, i) => {
            card.classList.toggle('ativo', i === indiceAtual);
        });

        indicadores.forEach((btn, i) => {
            btn.classList.toggle('ativo', i === indiceAtual);
        });
    }

    function abrirLeque(indiceInicial) {
        cancelarAnimacoesCards();
        const cardClicado = cards[indiceInicial];

        // 1. Captura a posição e o tamanho exatos da carta antes de abrir
        const inicio = cardClicado.getBoundingClientRect();

        estaEspalhado = true;
        resetarIman(true);
        atualizarTextoBotaoVoltar();
        lequeSection.classList.add('espalhado');
        mostrarCategoria(indiceInicial);

        // 2. Captura a posição e o tamanho finais na tela
        const fim = cardClicado.getBoundingClientRect();

        // 3. Calcula o deslocamento e a escala entre o ponto inicial e o final
        const dx = (inicio.left + inicio.width / 2) - (fim.left + fim.width / 2);
        const dy = (inicio.top + inicio.height / 2) - (fim.top + fim.height / 2);
        const escalaX = inicio.width / fim.width;
        const escalaY = inicio.height / fim.height;

        // 4. Anima a carta viajando e expandindo suavemente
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
                duration: 900,
                easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
                fill: 'none'
            }
        );

        // 5. Revela o texto interno suavemente
        const conteudo = cardClicado.querySelector('.card-conteudo');
        if (conteudo) {
            conteudo.animate(
                [
                    { opacity: 0, transform: 'translateY(14px)' },
                    { opacity: 1, transform: 'translateY(0)' }
                ],
                {
                    duration: 600,
                    delay: 260,
                    easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
                    fill: 'backwards'
                }
            );
        }
    }

    function recolherLeque() {
        cancelarAnimacoesCards();
        estaEspalhado = false;
        lequeSection.classList.remove('espalhado');
        cards.forEach(card => card.classList.remove('ativo'));
        indicadores.forEach(btn => btn.classList.remove('ativo'));
    }

    // Botão deslizante para distribuir/agrupar as cartas
    toggleMesa.addEventListener('click', alternarModoMesa);

    // Clique nos cartões
    cards.forEach((card, index) => {
        card.addEventListener('click', () => {
            if (!estaEspalhado) {
                abrirLeque(index);
            }
        });
    });

    // Setas de navegação
    btnPrev.addEventListener('click', () => mostrarCategoria(indiceAtual - 1));
    btnNext.addEventListener('click', () => mostrarCategoria(indiceAtual + 1));
    btnRecolher.addEventListener('click', recolherLeque);

    // Indicadores inferiores
    indicadores.forEach((btn, index) => {
        btn.addEventListener('click', () => mostrarCategoria(index));
    });

    document.addEventListener('keydown', (e) => {
        if (!estaEspalhado) return;
        if (e.key === 'ArrowRight') mostrarCategoria(indiceAtual + 1);
        if (e.key === 'ArrowLeft') mostrarCategoria(indiceAtual - 1);
        if (e.key === 'Escape') recolherLeque();
    });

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

    // Paleta oficial Emerald Cyber (RGB para controle fino de transparência)
    const CORES = {
        petroleo: '22, 76, 66',    // #164C42
        profundo: '44, 125, 103',  // #2C7D67
        medio: '58, 166, 137',     // #3AA689
        turquesa: '72, 207, 171',  // #48CFAB
        menta: '85, 242, 201'      // #55F2C9
    };

    // Ciclos de ondas lentos e contínuos (entre 42s e 56s)
    const TWO_PI = Math.PI * 2;
    const VEL_ONDA_1 = TWO_PI / 48; // 48s — ondulação horizontal principal
    const VEL_ONDA_2 = TWO_PI / 56; // 56s — ondulação diagonal secundária
    const VEL_ONDA_3 = TWO_PI / 42; // 42s — ondulação diagonal cruzada sutil

    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let prefersReducedMotion = reducedMotionQuery.matches;

    // Sprite pré-renderizado de brilho neon (#55F2C9) para alto desempenho na GPU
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

    let elapsedTime = 10; // inicia com a onda já em formato orgânico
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
