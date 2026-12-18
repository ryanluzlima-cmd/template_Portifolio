document.addEventListener('DOMContentLoaded', () => {
    // =========================================
    // 1. EFEITO DE CÓDIGO DECIFRADO (SCRAMBLE)
    // =========================================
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

