// Interface: lê o formulário, chama o sorteio e desenha os times.
const LIMITE_JOGADORES = 60;
const LIMITE_TIMES = 10;
const CHAVE = 'sorteio-times';
const COLETES = ['Laranja', 'Azul', 'Amarelo', 'Branco', 'Vermelho', 'Roxo', 'Preto', 'Rosa', 'Cinza', 'Verde'];

const $ = (id) => document.getElementById(id);

let jogadores = [];
let textoParaCopiar = '';

const novoJogador = (nome = '', nivel = 'mediano') => ({ nome, nivel });

// Cria elementos usando textContent, então nomes digitados nunca viram HTML.
function criar(tag, classe, texto) {
  const el = document.createElement(tag);
  if (classe) el.className = classe;
  if (texto !== undefined) el.textContent = texto;
  return el;
}

function salvar() {
  try {
    localStorage.setItem(CHAVE, JSON.stringify({ jogadores, times: $('qtd-times').value }));
  } catch { /* navegador sem armazenamento: segue sem salvar */ }
}

function carregar() {
  try {
    const dados = JSON.parse(localStorage.getItem(CHAVE));
    if (Array.isArray(dados?.jogadores) && dados.jogadores.length >= 2) {
      jogadores = dados.jogadores
        .slice(0, LIMITE_JOGADORES)
        .map((j) => novoJogador(String(j.nome || ''), NIVEIS[j.nivel] ? j.nivel : 'mediano'));
      $('qtd-times').value = dados.times || 2;
      return;
    }
  } catch { /* dados inválidos: começa do zero */ }
  jogadores = Array.from({ length: 10 }, () => novoJogador());
}

// O resultado fica desatualizado quando a lista muda.
function descartarResultado() {
  $('sorteados').hidden = true;
  $('vazio').hidden = false;
  $('erro').hidden = true;
}

function alterado() {
  descartarResultado();
  atualizarResumo();
  salvar();
}

function atualizarResumo() {
  const partes = Object.entries(NIVEIS).map(
    ([chave, n]) => `${n.icone} ${jogadores.filter((j) => j.nivel === chave).length} ${n.rotulo.toLowerCase()}`
  );
  $('resumo').textContent = partes.join('  ·  ');
}

function linhaJogador(jogador, i) {
  const item = criar('li', 'jogador');

  const nome = criar('input', 'nome');
  nome.id = `nome-${i}`;
  nome.value = jogador.nome;
  nome.placeholder = `Jogador ${i + 1}`;
  nome.maxLength = 30;
  nome.autocomplete = 'off';
  nome.setAttribute('aria-label', `Nome do jogador ${i + 1}`);
  nome.addEventListener('input', () => { jogador.nome = nome.value; alterado(); });
  nome.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    $(`nome-${i + 1}`)?.focus();
  });

  const niveis = criar('div', 'niveis');
  niveis.setAttribute('role', 'radiogroup');
  niveis.setAttribute('aria-label', `Nível do jogador ${i + 1}`);
  for (const [chave, n] of Object.entries(NIVEIS)) {
    const opcao = criar('label', `nivel ${chave}`);
    const radio = criar('input');
    radio.type = 'radio';
    radio.name = `nivel-${i}`;
    radio.id = `nivel-${i}-${chave}`;
    radio.checked = jogador.nivel === chave;
    radio.addEventListener('change', () => { jogador.nivel = chave; alterado(); });
    opcao.append(radio, criar('span', '', `${n.icone} ${n.rotulo}`));
    niveis.append(opcao);
  }

  const remover = criar('button', 'remover', '×');
  remover.type = 'button';
  remover.setAttribute('aria-label', `Remover jogador ${i + 1}`);
  remover.disabled = jogadores.length <= 2;
  remover.addEventListener('click', () => { jogadores.splice(i, 1); desenharLista(); alterado(); });

  item.append(nome, remover, niveis);
  return item;
}

function desenharLista() {
  $('lista').replaceChildren(...jogadores.map(linhaJogador));
  $('qtd-jogadores').value = jogadores.length;
  $('adicionar').disabled = jogadores.length >= LIMITE_JOGADORES;
  atualizarResumo();
}

function definirQuantidade(valor) {
  const total = Math.min(LIMITE_JOGADORES, Math.max(2, Math.trunc(valor) || 2));
  while (jogadores.length < total) jogadores.push(novoJogador());
  jogadores.length = total;
  desenharLista();
  alterado();
}

function mostrarErro(mensagem) {
  $('erro').textContent = mensagem;
  $('erro').hidden = false;
}

function sortear(evento) {
  evento.preventDefault();
  descartarResultado();

  const quantidade = Number($('qtd-times').value);
  const maximo = Math.min(LIMITE_TIMES, jogadores.length);
  if (!Number.isInteger(quantidade) || quantidade < 2 || quantidade > maximo) {
    return mostrarErro(`Escolha de 2 a ${maximo} times para ${jogadores.length} jogadores.`);
  }

  const nomeados = jogadores.map((j, i) => ({ ...j, nome: j.nome.trim() || `Jogador ${i + 1}` }));
  desenharResultado(montarTimes(nomeados, quantidade));
  $('resultado').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function desenharResultado(times) {
  const { percentual, diferenca } = calcularEquilibrio(times);
  const classificacao = percentual >= 90 ? 'Excelente' : percentual >= 75 ? 'Bom' : 'Desigual';
  const tamanhos = times.map((t) => t.jogadores.length);
  const sobra = Math.max(...tamanhos) !== Math.min(...tamanhos);

  $('percentual').textContent = `${percentual}% · ${classificacao}`;
  $('medidor').value = percentual;
  $('explicacao').textContent =
    (diferenca === 0
      ? 'Todos os times somam os mesmos pontos.'
      : `Diferença de ${diferenca} ${diferenca === 1 ? 'ponto' : 'pontos'} entre o time mais forte e o mais fraco.`) +
    (sobra ? ' Os times têm tamanhos diferentes porque a divisão não é exata.' : '') +
    ' Bom vale 3, mediano 2 e ruim 1.';

  $('times').replaceChildren(...times.map((time, i) => {
    const cartao = criar('article', 'time');
    cartao.style.setProperty('--colete', `var(--colete-${i})`);

    const topo = criar('header');
    topo.append(
      criar('h3', '', `Time ${COLETES[i]}`),
      criar('p', '', `${time.jogadores.length} jogadores · ${time.pontos} pontos · média ${(time.pontos / time.jogadores.length).toFixed(1).replace('.', ',')}`)
    );

    const lista = criar('ul');
    for (const j of time.jogadores) {
      const item = criar('li');
      const icone = criar('span', '', NIVEIS[j.nivel].icone);
      icone.setAttribute('role', 'img');
      icone.setAttribute('aria-label', NIVEIS[j.nivel].rotulo);
      item.append(icone, criar('span', '', j.nome));
      lista.append(item);
    }
    cartao.append(topo, lista);
    return cartao;
  }));

  textoParaCopiar = times
    .map((t, i) => `Time ${COLETES[i]}\n` + t.jogadores.map((j) => `${NIVEIS[j.nivel].icone} ${j.nome}`).join('\n'))
    .join('\n\n');
  $('copiar').textContent = 'Copiar times';
  $('vazio').hidden = true;
  $('sorteados').hidden = false;
}

async function copiar() {
  try {
    await navigator.clipboard.writeText(textoParaCopiar);
    $('copiar').textContent = 'Times copiados';
  } catch {
    // Sem acesso à área de transferência: mostra o texto selecionado.
    const area = criar('textarea', 'copia-manual');
    area.value = textoParaCopiar;
    area.readOnly = true;
    area.rows = 10;
    $('times').append(area);
    area.select();
  }
}

function preencherExemplo() {
  const exemplo = [
    ['Rafa', 'bom'], ['Bruno', 'bom'], ['Caio', 'bom'], ['Diego', 'mediano'], ['Edu', 'mediano'],
    ['Felipe', 'mediano'], ['Gustavo', 'mediano'], ['Hugo', 'ruim'], ['Igor', 'ruim'], ['João', 'ruim'],
  ];
  jogadores = exemplo.map(([nome, nivel]) => novoJogador(nome, nivel));
  desenharLista();
  alterado();
}

$('formulario').addEventListener('submit', sortear);
$('qtd-jogadores').addEventListener('change', (e) => definirQuantidade(e.target.valueAsNumber));
$('qtd-jogadores').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') { e.preventDefault(); definirQuantidade(e.target.valueAsNumber); }
});
$('qtd-times').addEventListener('input', alterado);
$('adicionar').addEventListener('click', () => {
  definirQuantidade(jogadores.length + 1);
  $(`nome-${jogadores.length - 1}`).focus();
});
$('exemplo').addEventListener('click', preencherExemplo);
// "Limpar" pede um segundo toque para não apagar a lista sem querer.
$('limpar').addEventListener('click', (e) => {
  const botao = e.currentTarget;
  if (botao.dataset.confirmar) {
    jogadores = jogadores.map(() => novoJogador());
    desenharLista();
    alterado();
    delete botao.dataset.confirmar;
    botao.textContent = 'Limpar';
    return;
  }
  botao.dataset.confirmar = '1';
  botao.textContent = 'Confirmar limpeza';
  setTimeout(() => { delete botao.dataset.confirmar; botao.textContent = 'Limpar'; }, 3000);
});
$('copiar').addEventListener('click', copiar);

carregar();
desenharLista();
