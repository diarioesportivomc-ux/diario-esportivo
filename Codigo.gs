/**
 * Controle de acesso e ligação entre Time e Jogador do Diário Esportivo.
 * Cole este código em um projeto novo do script.google.com.
 * 1. Preencha CLIENT_ID. 2. Execute configurar(): ela cria a planilha. 3. Implante como App da Web.
 */
const CLIENT_ID = '';           // o mesmo Client ID usado no app
const ABA = 'Acessos';
const COLUNAS = ['E-mail', 'Nome', 'Jogador', 'Time', 'Primeira entrada'];
const ABA_PUB = 'Publicações';   // o que cada time envia aos seus jogadores
const COL_PUB = ['Técnico', 'Tipo', 'E-mail do jogador', 'ID do atleta', 'Atualizado em', 'Dados'];
const ABA_RESP = 'Respostas';    // quem vai a cada jogo
const COL_RESP = ['Técnico', 'ID do jogo', 'ID do atleta', 'Resposta', 'E-mail', 'Quando'];
const PEDACO = 45000;            // limite de texto por célula

function configurar() {
  // Funciona dentro de uma planilha ou em um projeto avulso do script.google.com.
  const props = PropertiesService.getScriptProperties();
  const salva = props.getProperty('PLANILHA');
  const ss = SpreadsheetApp.getActiveSpreadsheet() || (salva ? SpreadsheetApp.openById(salva) : SpreadsheetApp.create('Diário Esportivo - Acessos'));
  props.setProperty('PLANILHA', ss.getId());
  const aba = ss.getSheetByName(ABA) || ss.insertSheet(ABA);
  if (aba.getLastRow() === 0) aba.appendRow(COLUNAS);
  aba.setFrozenRows(1);
  aba.getRange(1, 1, 1, COLUNAS.length).setFontWeight('bold');
  aba.getRange('C2:D500').insertCheckboxes();
  [[ABA_PUB, COL_PUB], [ABA_RESP, COL_RESP]].forEach(function (x) {
    const outra = ss.getSheetByName(x[0]) || ss.insertSheet(x[0]);
    if (outra.getLastRow() === 0) outra.appendRow(x[1]);
    outra.setFrozenRows(1);
  });
  console.log('Planilha de acessos: ' + ss.getUrl());
}

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    const conta = consultar(d.token);
    if (!conta.ok || !d.acao) return responder(conta);
    if (d.acao === 'publicar') return responder(conta.time ? publicar(conta.email, d) : negar('Time'));
    if (d.acao === 'meutime') return responder(conta.jogador ? meuTime(conta.email) : negar('Jogador'));
    if (d.acao === 'responder') return responder(conta.jogador ? guardarResposta(conta.email, d) : negar('Jogador'));
    return responder({ ok: false, erro: 'Pedido desconhecido.' });
  } catch (erro) {
    return responder({ ok: false, erro: 'Não foi possível consultar a liberação de acesso.' });
  }
}

function consultar(token) {
  if (!CLIENT_ID) return { ok: false, erro: 'Controle de acesso sem Client ID.' };
  if (!token) return { ok: false, erro: 'Entre de novo com o Google.' };
  // O Google confirma de quem é o login e se ele foi feito neste app.
  const r = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?access_token=' + encodeURIComponent(token), { muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) return { ok: false, erro: 'Login do Google expirado. Entre de novo.' };
  const info = JSON.parse(r.getContentText());
  if (info.aud !== CLIENT_ID || !info.email || String(info.email_verified) !== 'true') return { ok: false, erro: 'Login do Google não reconhecido.' };
  const email = String(info.email).trim().toLowerCase();

  const trava = LockService.getScriptLock();
  trava.waitLock(10000);
  try {
    const aba = SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('PLANILHA')).getSheetByName(ABA);
    const linhas = aba.getRange(1, 1, Math.max(aba.getLastRow(), 1), COLUNAS.length).getValues();
    const iguais = linhas.slice(1).filter(function (l) { return String(l[0]).trim().toLowerCase() === email; });
    if (iguais.length) {
      return { ok: true, email: email, jogador: iguais.some(function (l) { return l[2] === true; }), time: iguais.some(function (l) { return l[3] === true; }) };
    }
    // E-mail novo entra desmarcado na primeira linha livre, para você decidir.
    let livre = linhas.findIndex(function (l, i) { return i > 0 && !String(l[0]).trim(); });
    livre = livre < 0 ? linhas.length + 1 : livre + 1;
    aba.getRange(livre, 1, 1, COLUNAS.length).setValues([[email, '', false, false, new Date()]]);
    return { ok: true, email: email, jogador: false, time: false };
  } finally {
    trava.releaseLock();
  }
}

function negar(modo) { return { ok: false, erro: 'O acesso ' + modo + ' não está habilitado para este e-mail.' }; }

function abaPor(nome) {
  return SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('PLANILHA')).getSheetByName(nome);
}
function linhasDe(aba) {
  const n = aba.getLastRow();
  return n < 2 ? [] : aba.getRange(2, 1, n - 1, aba.getLastColumn()).getValues();
}
// Regrava as linhas e limpa só o que sobrou embaixo.
function regravar(aba, linhas, antes) {
  const larg = Math.max(aba.getLastColumn(), Math.max.apply(null, linhas.map(function (l) { return l.length; }).concat([1])));
  const cheias = linhas.map(function (l) { return l.concat(new Array(larg - l.length).fill('')); });
  while (cheias.length < antes) cheias.push(new Array(larg).fill(''));
  if (cheias.length) aba.getRange(2, 1, cheias.length, larg).setValues(cheias);
}
// O til no começo impede que a planilha leia um pedaço de texto como fórmula.
function partir(dados) {
  const t = JSON.stringify(dados), p = [];
  for (let i = 0; i < t.length; i += PEDACO) p.push('~' + t.slice(i, i + PEDACO));
  return p;
}
function juntar(linha) {
  return JSON.parse(linha.slice(5).filter(String).map(function (x) { return String(x).slice(1); }).join(''));
}
function limpo(v) { return String(v || '').replace(/[^\w-]/g, '').slice(0, 60); }
// O jogador recebe um código do time, não o e-mail do técnico.
function codigo(email) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, email).slice(0, 6).map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
}

function publicar(tecnico, d) {
  const trava = LockService.getScriptLock();
  trava.waitLock(20000);
  try {
    if (!d.soRespostas) {
      const aba = abaPor(ABA_PUB), atuais = linhasDe(aba), agora = new Date();
      const ficam = atuais.filter(function (l) { return l[0] && l[0] !== tecnico; });
      const atletas = (d.atletas || []).slice(0, 80);
      if (atletas.length) {
        ficam.push([tecnico, 'time', '', '', agora].concat(partir(d.time)));
        atletas.forEach(function (a) { ficam.push([tecnico, 'atleta', String(a.email).trim().toLowerCase().replace(/^[=+@-]+/, ''), limpo(a.id), agora].concat(partir(a.dados))); });
      }
      regravar(aba, ficam, atuais.length);
    }
    const respostas = {};
    linhasDe(abaPor(ABA_RESP)).forEach(function (l) { if (l[0] === tecnico) (respostas[l[1]] = respostas[l[1]] || {})[l[2]] = l[3]; });
    return { ok: true, respostas: respostas };
  } finally { trava.releaseLock(); }
}

function meuTime(email) {
  const pub = linhasDe(abaPor(ABA_PUB)), resp = linhasDe(abaPor(ABA_RESP));
  const times = pub.filter(function (l) { return l[1] === 'atleta' && l[2] === email; }).map(function (l) {
    const t = pub.find(function (x) { return x[0] === l[0] && x[1] === 'time'; });
    if (!t) return null;
    const r = {};
    resp.forEach(function (x) { if (x[0] === l[0] && x[2] === l[3]) r[x[1]] = x[3]; });
    return Object.assign({}, juntar(t), { id: codigo(l[0]), atleta: l[3], eu: juntar(l), respostas: r });
  }).filter(Boolean);
  return { ok: true, times: times };
}

function guardarResposta(email, d) {
  const trava = LockService.getScriptLock();
  trava.waitLock(20000);
  try {
    // Só responde quem está ligado a esse time com esse cadastro de atleta.
    const v = linhasDe(abaPor(ABA_PUB)).find(function (l) { return l[1] === 'atleta' && l[2] === email && l[3] === d.atleta && codigo(l[0]) === d.time; });
    if (!v || ['sim', 'nao'].indexOf(d.resposta) < 0 || !limpo(d.jogo)) return { ok: false, erro: 'Este jogo não está mais disponível.' };
    const aba = abaPor(ABA_RESP), linhas = linhasDe(aba), jogo = limpo(d.jogo);
    const i = linhas.findIndex(function (l) { return l[0] === v[0] && l[1] === jogo && l[2] === v[3]; });
    aba.getRange(i < 0 ? aba.getLastRow() + 1 : i + 2, 1, 1, COL_RESP.length).setValues([[v[0], jogo, v[3], d.resposta, email, new Date()]]);
    return { ok: true };
  } finally { trava.releaseLock(); }
}

function responder(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
