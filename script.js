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

