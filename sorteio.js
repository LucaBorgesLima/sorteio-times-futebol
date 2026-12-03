// Regras de sorteio. Não depende da página, então pode ser testado sozinho.
const NIVEIS = {
  bom:     { rotulo: 'Bom',     icone: '🟢', pontos: 3 },
  mediano: { rotulo: 'Mediano', icone: '🟡', pontos: 2 },
  ruim:    { rotulo: 'Ruim',    icone: '🔴', pontos: 1 },
};

// Fisher-Yates: embaralha uma cópia da lista.
function embaralhar(lista) {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

const amplitude = (valores) => Math.max(...valores) - Math.min(...valores);

// Bons, ruins e total de jogadores não podem diferir em mais de 1 entre os times.
function divisaoJusta(times) {
  return ['bom', 'ruim'].every((n) => amplitude(times.map((t) => t[n])) <= 1) &&
    amplitude(times.map((t) => t.jogadores.length)) <= 1;
}

// Quanto menor o custo, melhor: primeiro iguala os pontos, depois os medianos.
function custo(times) {
  const quadrados = (chave) => times.reduce((soma, t) => soma + t[chave] ** 2, 0);
  return quadrados('pontos') * 10000 + quadrados('mediano');
}

function mover(jogador, origem, destino) {
  origem.jogadores.splice(origem.jogadores.indexOf(jogador), 1);
  destino.jogadores.push(jogador);
  for (const [time, sinal] of [[origem, -1], [destino, 1]]) {
    time.pontos += sinal * NIVEIS[jogador.nivel].pontos;
    time[jogador.nivel] += sinal;
  }
}

// Tenta uma troca (ou passagem) de jogadores que melhore o equilíbrio.
function melhorar(times) {
  const atual = custo(times);
  for (const a of times) {
    for (const b of times) {
      if (a === b) continue;
      for (const x of [...a.jogadores]) {
        // null = o jogador passa de um time para outro sem troca.
        for (const y of [null, ...b.jogadores]) {
          mover(x, a, b);
          if (y) mover(y, b, a);
          if (divisaoJusta(times) && custo(times) < atual) return true;
          if (y) mover(y, a, b);
          mover(x, b, a);
        }
      }
    }
  }
  return false;
}

/*
 * 1) Distribui um nível por vez. Cada jogador vai para o time que tem menos
 *    daquele nível, depois menos jogadores, depois menos pontos.
 * 2) Faz trocas para aproximar os pontos, mantendo bons e ruins bem divididos.
 *    Os medianos são os que compensam as diferenças.
 */
function montarTimes(jogadores, quantidade) {
  const times = embaralhar(
    Array.from({ length: quantidade }, () => ({ jogadores: [], pontos: 0, bom: 0, mediano: 0, ruim: 0 }))
  );

  for (const nivel of Object.keys(NIVEIS)) {
    for (const jogador of embaralhar(jogadores.filter((j) => j.nivel === nivel))) {
      const [destino] = [...times].sort((a, b) =>
        a[nivel] - b[nivel] ||
        a.jogadores.length - b.jogadores.length ||
        a.pontos - b.pontos
      );
      destino.jogadores.push(jogador);
      destino.pontos += NIVEIS[nivel].pontos;
      destino[nivel] += 1;
    }
  }

  while (melhorar(times));

  // Mostra cada time na ordem bom, mediano, ruim.
  for (const time of times) {
    time.jogadores.sort((a, b) => NIVEIS[b.nivel].pontos - NIVEIS[a.nivel].pontos);
  }
  return times;
}

// 100% = todos os times com a mesma soma de pontos.
function calcularEquilibrio(times) {
  const pontos = times.map((t) => t.pontos);
  const maior = Math.max(...pontos);
  const diferenca = maior - Math.min(...pontos);
  return { percentual: Math.round((1 - diferenca / maior) * 100), diferenca };
}

if (typeof module !== 'undefined') module.exports = { NIVEIS, montarTimes, calcularEquilibrio };
