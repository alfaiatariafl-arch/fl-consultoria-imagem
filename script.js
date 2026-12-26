const DB_NOME = "FLConsultoriaOffline";
const DB_VERSAO = 1;
const STORE = "clientes";

let db;
let paginaAtual = "inicio";
let clienteAtual = null;
let temporizadorToast;

const ETAPAS = [
  "Entrevista e cadastro inicial",
  "Análise de estilo e personalidade",
  "Análise de biotipo e proporções",
  "Coloração pessoal",
  "Análise do guarda-roupa",
  "Planejamento de looks",
  "Plano estratégico de compras",
  "Apresentação do relatório final"
];

const CAMPOS = [
  {titulo:"Dados pessoais", campos:[
    ["nome","Nome completo","text"],
    ["cpf","CPF","text"],
    ["nascimento","Data de nascimento","date"],
    ["telefone","Telefone / WhatsApp","tel"],
    ["email","E-mail","email"],
    ["profissao","Profissão","text"],
    ["cidade","Cidade","text"],
    ["consultor","Consultor responsável","text"],
    ["inicio","Data de início","date"],
    ["objetivo","Objetivos da consultoria","area"],
    ["estiloVida","Rotina, profissão e estilo de vida","area"]
  ]},
  {titulo:"Entrevista e identidade", campos:[
    ["personalidade","Como o cliente se descreve?","area"],
    ["imagemAtual","Como acredita que sua imagem é percebida hoje?","area"],
    ["imagemDesejada","Como deseja ser percebido?","area"],
    ["dificuldades","Principais dificuldades ao se vestir","area"],
    ["referencias","Referências, inspirações e preferências","area"]
  ]},
  {titulo:"Análise de estilo", campos:[
    ["estiloPrincipal","Estilo predominante","select",["Clássico","Elegante","Contemporâneo","Casual","Esportivo","Criativo","Romântico","Dramático"]],
    ["estiloSecundario","Estilo complementar","select",["Clássico","Elegante","Contemporâneo","Casual","Esportivo","Criativo","Romântico","Dramático"]],
    ["analiseEstilo","Diagnóstico de estilo e observações","area"]
  ]},
  {titulo:"Biotipo e proporções", campos:[
    ["altura","Altura","text"],
    ["manequim","Numeração habitual","text"],
    ["ombros","Características dos ombros","text"],
    ["proporcoes","Observações de proporções","area"],
    ["biotipo","Análise de biotipo e recomendações de caimento","area"],
    ["modelagens","Modelagens e cortes recomendados","area"]
  ]},
  {titulo:"Coloração pessoal", campos:[
    ["subtom","Subtom identificado","select",["Quente","Frio","Neutro","Em análise"]],
    ["cartela","Cartela de cores","text"],
    ["contraste","Nível de contraste","text"],
    ["coresFavoraveis","Cores favoráveis","area"],
    ["coresEvitar","Cores a evitar ou usar com atenção","area"],
    ["combinacoesCores","Combinações recomendadas","area"]
  ]},
  {titulo:"Guarda-roupa atual", campos:[
    ["pecasExistentes","Peças que o cliente já possui","area"],
    ["pontosFortes","Pontos fortes do guarda-roupa","area"],
    ["lacunas","Peças que estão faltando","area"],
    ["pecasDescartar","Peças que precisam ser revistas","area"]
  ]},
  {titulo:"Planejamento de looks", campos:[
    ["looksTrabalho","Looks para trabalho e compromissos profissionais","area"],
    ["looksSocial","Looks sociais e eventos","area"],
    ["looksCasual","Looks casuais e lazer","area"],
    ["combinacoes","Combinações sugeridas","area"]
  ]},
  {titulo:"Plano estratégico de compras", campos:[
    ["comprasPrioritarias","Compras prioritárias","area"],
    ["comprasFuturas","Compras futuras","area"],
    ["investimentos","Investimentos recomendados","area"]
  ]},
  {titulo:"Conclusão e acompanhamento", campos:[
    ["evolucao","Evolução observada durante a consultoria","area"],
    ["recomendacoes","Recomendações finais","area"],
    ["observacoes","Observações internas do consultor","area"]
  ]}
];

function abrirBanco() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NOME, DB_VERSAO);

    request.onupgradeneeded = () => {
      const banco = request.result;
      if (!banco.objectStoreNames.contains(STORE)) {
        banco.createObjectStore(STORE, {keyPath:"id"});
      }
    };

    request.onsuccess = () => {
      db = request.result;
      resolve(db);
    };

    request.onerror = () => reject(request.error);
  });
}

function todosClientes() {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly");
    const request = tx.objectStore(STORE).getAll();
    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject(request.error);
  });
}

function buscarCliente(id) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly");
    const request = tx.objectStore(STORE).get(id);
    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error);
  });
}

function gravarCliente(cliente) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(cliente);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

function apagarCliente(id) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

function novoId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2,9);
}

function escapar(valor) {
  return String(valor ?? "").replace(/[&<>"']/g, c => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;",
    '"':"&quot;", "'":"&#39;"
  })[c]);
}

function hoje() {
  const d = new Date();
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0,10);
}

function dataBR(valor) {
  if (!valor) return "—";
  const partes = valor.split("-");
  return partes.length === 3 ? `${partes[2]}/${partes[1]}/${partes[0]}` : valor;
}

function aviso(mensagem) {
  const el = document.getElementById("toast");
  el.textContent = mensagem;
  el.classList.add("show");
  clearTimeout(temporizadorToast);
  temporizadorToast = setTimeout(() => el.classList.remove("show"), 2600);
}

function alternarMenu() {
  document.getElementById("sidebar").classList.toggle("open");
}

function atualizarMenu(pagina) {
  document.querySelectorAll(".nav-item").forEach(b => {
    b.classList.toggle("active", b.dataset.page === pagina);
  });
  document.getElementById("sidebar").classList.remove("open");
}

async function abrirPagina(pagina) {
  paginaAtual = pagina;
  atualizarMenu(pagina);

  if (pagina === "inicio") await telaInicio();
  if (pagina === "clientes") await telaClientes();
  if (pagina === "backup") telaBackup();
}

function novoCliente() {
  clienteAtual = null;
  atualizarMenu("nova");
  telaFormulario({});
}

function campoHTML(campo, valor) {
  const [id, rotulo, tipo, opcoes] = campo;
  const v = valor || "";

  if (tipo === "area") {
    return `<div class="field full">
      <label for="${id}">${rotulo}</label>
      <textarea id="${id}" name="${id}">${escapar(v)}</textarea>
    </div>`;
  }

  if (tipo === "select") {
    return `<div class="field">
      <label for="${id}">${rotulo}</label>
      <select id="${id}" name="${id}">
        <option value="">Selecione</option>
        ${opcoes.map(o => `<option value="${escapar(o)}" ${v===o?"selected":""}>${escapar(o)}</option>`).join("")}
      </select>
    </div>`;
  }

  return `<div class="field">
    <label for="${id}">${rotulo}</label>
    <input id="${id}" name="${id}" type="${tipo}" value="${escapar(v)}">
  </div>`;
}

function telaFormulario(c) {
  const etapas = c.etapas || {};
  const fotos = c.fotos || [];

  document.getElementById("app").innerHTML = `
    <h1>${c.id ? "Ficha de consultoria" : "Nova consultoria"}</h1>
    <p class="subtitle">Preencha as informações e salve a evolução do cliente.</p>

    <form id="formCliente">
      ${CAMPOS.map((secao, indice) => `
        <div class="panel">
          <div class="form-section">
            <h2>${String(indice+1).padStart(2,"0")} · ${secao.titulo}</h2>
            <div class="form-grid">
              ${secao.campos.map(f => campoHTML(f,c[f[0]])).join("")}
            </div>
          </div>
        </div>
      `).join("")}

      <div class="panel">
        <h2>10 · Etapas da consultoria</h2>
        <p class="card-detail">Marque cada etapa conforme for concluída.</p>
        <div class="progress"><div id="barraEtapas" style="width:${progresso(etapas)}%"></div></div>
        <p class="card-detail" id="textoEtapas">${contarEtapas(etapas)} de ${ETAPAS.length} etapas concluídas</p>
        ${ETAPAS.map((nome,i) => `
          <label class="check-row">
            <input type="checkbox" name="etapa_${i}" ${etapas[i] ? "checked" : ""}
              onchange="atualizarEtapa(${i},this.checked)">
            <span>${nome}</span>
          </label>
        `).join("")}
      </div>

      <div class="panel">
        <h2>11 · Fotografias e referências</h2>
        <p class="card-detail">As imagens ficam armazenadas neste aparelho.</p>
        <div class="field">
          <label for="fotosInput">Adicionar fotografias</label>
          <input id="fotosInput" type="file" accept="image/*" multiple>
        </div>
        <div id="galeriaFotos" class="photo-grid" style="margin-top:15px">
          ${galeriaHTML(fotos)}
        </div>
      </div>

      <div class="actions no-print" style="margin-bottom:30px">
        <button class="button gold" type="submit">Salvar consultoria</button>
        <button class="button light" type="button" onclick="abrirPagina('clientes')">Voltar</button>
        ${c.id ? `<button class="button" type="button" onclick="gerarRelatorio('${c.id}')">Gerar relatório PDF</button>` : ""}
        ${c.id ? `<button class="button danger" type="button" onclick="confirmarExclusao('${c.id}')">Excluir ficha</button>` : ""}
      </div>
    </form>
  `;

  clienteAtual = c;

  document.getElementById("formCliente").addEventListener("submit", salvarFormulario);
  document.getElementById("fotosInput").addEventListener("change", adicionarFotos);
}

function contarEtapas(etapas) {
  return ETAPAS.filter((_,i) => etapas[i]).length;
}

function progresso(etapas) {
  return Math.round(contarEtapas(etapas) / ETAPAS.length * 100);
}

function atualizarEtapa(indice, marcado) {
  if (!clienteAtual) clienteAtual = {};
  if (!clienteAtual.etapas) clienteAtual.etapas = {};
  clienteAtual.etapas[indice] = marcado;

  const quantidade = contarEtapas(clienteAtual.etapas);
  const barra = document.getElementById("barraEtapas");
  const texto = document.getElementById("textoEtapas");

  if (barra) barra.style.width = progresso(clienteAtual.etapas) + "%";
  if (texto) texto.textContent = `${quantidade} de ${ETAPAS.length} etapas concluídas`;
}

function galeriaHTML(fotos) {
  if (!fotos.length) return `<div class="empty">Nenhuma fotografia adicionada.</div>`;

  return fotos.map((foto,i) => `
    <div class="photo-card">
      <img src="${foto.data}" alt="Fotografia da consultoria">
      <button type="button" onclick="removerFoto(${i})" aria-label="Remover foto">×</button>
    </div>
  `).join("");
}

async function adicionarFotos(evento) {
  const arquivos = [...evento.target.files];
  if (!clienteAtual) clienteAtual = {};
  if (!clienteAtual.fotos) clienteAtual.fotos = [];

  for (const arquivo of arquivos) {
    if (!arquivo.type.startsWith("image/")) continue;

    if (arquivo.size > 5 * 1024 * 1024) {
      aviso("Cada imagem deve ter até 5 MB.");
      continue;
    }

    const data = await lerArquivo(arquivo);
    clienteAtual.fotos.push({nome:arquivo.name, data});
  }

  document.getElementById("galeriaFotos").innerHTML = galeriaHTML(clienteAtual.fotos);
  evento.target.value = "";
  aviso("Fotografias adicionadas. Salve a ficha para guardar.");
}

function lerArquivo(arquivo) {
  return new Promise((resolve,reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(arquivo);
  });
}

function removerFoto(indice) {
  if (!clienteAtual || !clienteAtual.fotos) return;
  clienteAtual.fotos.splice(indice,1);
  document.getElementById("galeriaFotos").innerHTML = galeriaHTML(clienteAtual.fotos);
}

async function salvarFormulario(evento) {
  evento.preventDefault();

  const form = new FormData(evento.target);
  const dados = Object.fromEntries(form.entries());

  if (!dados.nome || !dados.nome.trim()) {
    aviso("Informe o nome do cliente.");
    document.getElementById("nome").focus();
    return;
  }

  const etapas = clienteAtual?.etapas || {};
  const fotos = clienteAtual?.fotos || [];

  ETAPAS.forEach((_,i) => {
    const check = document.querySelector(`[name="etapa_${i}"]`);
    if (check) etapas[i] = check.checked;
  });

  const cliente = {
    ...(clienteAtual || {}),
    ...dados,
    id: clienteAtual?.id || novoId(),
    etapas,
    fotos,
    status: dados.status || (contarEtapas(etapas) === ETAPAS.length ? "Concluída" : "Em andamento"),
    criadoEm: clienteAtual?.criadoEm || new Date().toISOString(),
    atualizadoEm: new Date().toISOString()
  };

  try {
    await gravarCliente(cliente);
    clienteAtual = cliente;
    aviso("Consultoria salva neste aparelho.");
    await abrirPagina("clientes");
  } catch (erro) {
    console.error(erro);
    aviso("Não foi possível salvar. Verifique o espaço disponível.");
  }
}

async function editarCliente(id) {
  const cliente = await buscarCliente(id);
  if (!cliente) return aviso("Cliente não encontrado.");

  clienteAtual = cliente;
  paginaAtual = "nova";
  atualizarMenu("nova");
  telaFormulario(cliente);
}

async function confirmarExclusao(id) {
  if (!confirm("Deseja excluir definitivamente esta ficha e suas fotografias?")) return;
  await apagarCliente(id);
  clienteAtual = null;
  aviso("Ficha excluída.");
  abrirPagina("clientes");
}

async function telaClientes() {
  const clientes = await todosClientes();

  document.getElementById("app").innerHTML = `
    <h1>Clientes</h1>
    <p class="subtitle">Cadastro e histórico das consultorias de imagem.</p>

    <div class="panel">
      <div class="panel-head">
        <h2>Clientes cadastrados (${clientes.length})</h2>
        <button class="button gold" onclick="novoCliente()">＋ Novo cliente</button>
      </div>
      <div class="field" style="margin-bottom:15px">
        <input id="busca" placeholder="Buscar cliente pelo nome ou CPF..." oninput="filtrarClientes(this.value)">
      </div>
      <div id="listaClientes">${tabelaClientes(clientes)}</div>
    </div>
  `;
}

function tabelaClientes(lista) {
  if (!lista.length) return `<div class="empty">Nenhum cliente cadastrado.</div>`;

  return `<div class="table-wrap"><table>
    <thead><tr><th>Cliente</th><th>Consultor</th><th>Início</th><th>Etapas</th><th>Ação</th></tr></thead>
    <tbody>
      ${lista.map(c => `
        <tr>
          <td><strong>${escapar(c.nome)}</strong></td>
          <td>${escapar(c.consultor || "—")}</td>
          <td>${dataBR(c.inicio)}</td>
          <td><span class="tag">${contarEtapas(c.etapas || {})}/${ETAPAS.length}</span></td>
          <td><button class="button light small" onclick="editarCliente('${c.id}')">Abrir ficha</button></td>
        </tr>
      `).join("")}
    </tbody>
  </table></div>`;
}

async function filtrarClientes(valor) {
  const termo = valor.toLowerCase().trim();
  const clientes = await todosClientes();
  const filtrados = clientes.filter(c =>
    (c.nome || "").toLowerCase().includes(termo) ||
    (c.cpf || "").toLowerCase().includes(termo)
  );
  const alvo = document.getElementById("listaClientes");
  if (alvo) alvo.innerHTML = tabelaClientes(filtrados);
}

async function telaInicio() {
  const clientes = await todosClientes();
  const ativos = clientes.filter(c => contarEtapas(c.etapas || {}) < ETAPAS.length);
  const concluidos = clientes.length - ativos.length;

  document.getElementById("app").innerHTML = `
    <h1>Visão geral</h1>
    <p class="subtitle">Gestão das consultorias de imagem da FL Alfaiataria.</p>

    <div class="grid">
      <div class="card">
        <div class="card-label">Clientes cadastrados</div>
        <div class="card-number">${clientes.length}</div>
        <div class="card-detail">Total de fichas</div>
      </div>
      <div class="card">
        <div class="card-label">Em andamento</div>
        <div class="card-number">${ativos.length}</div>
        <div class="card-detail">Consultorias ativas</div>
      </div>
      <div class="card">
        <div class="card-label">Concluídas</div>
        <div class="card-number">${concluidos}</div>
        <div class="card-detail">Todas as etapas marcadas</div>
      </div>
      <div class="card">
        <div class="card-label">Etapas por cliente</div>
        <div class="card-number">${ETAPAS.length}</div>
        <div class="card-detail">Consultoria completa</div>
      </div>
    </div>

    <div class="panel">
      <div class="panel-head">
        <h2>Consultorias recentes</h2>
        <button class="button gold" onclick="novoCliente()">＋ Nova consultoria</button>
      </div>
      ${tabelaClientes(clientes.sort((a,b) =>
        (b.atualizadoEm || "").localeCompare(a.atualizadoEm || "")
      ).slice(0,5))}
    </div>

    <div class="quote">
      <strong>FL ALFAIATARIA</strong><br>
      Não vendemos apenas roupas. Transformamos a experiência de vestir-se bem
      em um momento de confiança, elegância e realização pessoal.
    </div>
  `;
}

function telaBackup() {
  document.getElementById("app").innerHTML = `
    <h1>Backup e segurança</h1>
    <p class="subtitle">Proteja as fichas e fotografias das consultorias.</p>

    <div class="panel">
      <h2>Exportar dados</h2>
      <p class="card-detail">Cria um arquivo com os clientes, informações, etapas e fotografias.</p>
      <button class="button gold" onclick="exportarBackup()">Baixar backup completo</button>
    </div>

    <div class="panel">
      <h2>Restaurar dados</h2>
      <p class="card-detail">Selecione um backup anteriormente exportado neste sistema.</p>
      <div class="field">
        <label for="arquivoBackup">Arquivo de backup (.json)</label>
        <input type="file" id="arquivoBackup" accept=".json,application/json">
      </div>
      <button class="button" style="margin-top:12px" onclick="importarBackup()">Restaurar backup</button>
    </div>

    <div class="backup-note">
      <strong>Atenção:</strong> os dados ficam armazenados neste navegador e aparelho.
      Faça backups regularmente e guarde uma cópia em local seguro.
      A restauração substitui os registros existentes pelos dados do arquivo escolhido.
    </div>
  `;
}

async function exportarBackup() {
  const clientes = await todosClientes();
  const pacote = {
    sistema: "FL Consultoria de Imagem",
    versao: 1,
    exportadoEm: new Date().toISOString(),
    clientes
  };

  const blob = new Blob([JSON.stringify(pacote)], {type:"application/json"});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `FL-Consultoria-Backup-${hoje()}.json`;
  a.click();
  URL.revokeObjectURL(url);
  aviso("Backup preparado.");
}

async function importarBackup() {
  const input = document.getElementById("arquivoBackup");
  const arquivo = input.files[0];

  if (!arquivo) return aviso("Selecione um arquivo de backup.");
  if (!confirm("A restauração substituirá todos os registros atuais. Continuar?")) return;

  try {
    const pacote = JSON.parse(await arquivo.text());

    if (!Array.isArray(pacote.clientes)) {
      throw new Error("Arquivo de backup inválido.");
    }

    const tx = db.transaction(STORE, "readwrite");
    const store = tx.objectStore(STORE);
    store.clear();
    pacote.clientes.forEach(c => store.put(c));

    tx.oncomplete = () => {
      aviso("Backup restaurado com sucesso.");
      abrirPagina("inicio");
    };
    tx.onerror = () => aviso("Erro ao restaurar backup.");
  } catch (erro) {
    console.error(erro);
    aviso("Não foi possível ler esse backup.");
  }
}

function gerarRelatorio(id) {
  buscarCliente(id).then(c => {
    if (!c) return aviso("Cliente não encontrado.");

    const secoes = CAMPOS.map(secao => {
      const preenchidos = secao.campos.filter(f => c[f[0]]);
      if (!preenchidos.length) return "";

      return `
        <section>
          <h2>${escapar(secao.titulo)}</h2>
          ${preenchidos.map(f => `
            <div class="item">
              <strong>${escapar(f[1])}</strong>
              <p>${escapar(c[f[0]]).replace(/\n/g,"<br>")}</p>
            </div>
          `).join("")}
        </section>
      `;
    }).join("");

    const fotos = (c.fotos || []).map(f =>
      `<img src="${f.data}" alt="Imagem de referência">`
    ).join("");

    const janela = window.open("", "_blank");
    if (!janela) return aviso("Permita a abertura de janelas para gerar o PDF.");

    janela.document.write(`
      <!DOCTYPE html>
      <html lang="pt-BR">
      <head>
        <meta charset="UTF-8">
        <title>Relatório FL - ${escapar(c.nome)}</title>
        <style>
          * { box-sizing:border-box; }
          body { font-family:Arial,sans-serif; color:#263342; margin:32px; line-height:1.6; }
          header { border-bottom:3px solid #b5965b; padding-bottom:18px; margin-bottom:25px; }
          .logo { color:#b5965b; font-size:28px; letter-spacing:5px; font-weight:bold; }
          .sub { color:#7b8490; font-size:10px; letter-spacing:2px; }
          h1 { color:#101d2c; font-size:25px; }
          h2 { color:#b5965b; font-size:16px; border-bottom:1px solid #e7e4de; padding-bottom:6px; }
          section { margin-top:25px; page-break-inside:avoid; }
          .dados { background:#f4f3f0; padding:15px; border-radius:8px; font-size:12px; }
          .item { margin:12px 0; }
          .item strong { font-size:12px; }
          p { font-size:13px; margin:4px 0; }
          .fotos { display:grid; grid-template-columns:repeat(2,1fr); gap:12px; }
          .fotos img { width:100%; max-height:260px; object-fit:contain; }
          footer { margin-top:40px; border-top:1px solid #ddd; padding-top:15px; text-align:center; color:#b5965b; font-size:10px; letter-spacing:2px; }
          @media print { body { margin:16mm; } .nao-imprimir { display:none; } }
        </style>
      </head>
      <body>
        <header>
          <div class="logo">FL</div>
          <div class="sub">ALFAIATARIA · CONSULTORIA DE IMAGEM</div>
        </header>

        <h1>Relatório de Consultoria de Imagem</h1>
        <div class="dados">
          <strong>Cliente:</strong> ${escapar(c.nome)}<br>
          <strong>Consultor:</strong> ${escapar(c.consultor || "—")}<br>
          <strong>Profissão:</strong> ${escapar(c.profissao || "—")}<br>
          <strong>Início:</strong> ${dataBR(c.inicio)}<br>
          <strong>Etapas concluídas:</strong> ${contarEtapas(c.etapas || {})} de ${ETAPAS.length}
        </div>

        ${secoes}

        <section>
          <h2>Registro visual</h2>
          <div class="fotos">${fotos || "<p>Nenhuma fotografia adicionada.</p>"}</div>
        </section>

        <footer>FL ALFAIATARIA<br>IMAGEM, IDENTIDADE E ELEGÂNCIA.</footer>

        <script>
          window.onload = function() {
            setTimeout(function(){ window.print(); }, 700);
          };
        <\/script>
      </body>
      </html>
    `);

    janela.document.close();
  });
}

function atualizarConexao() {
  const el = document.getElementById("statusConexao");
  if (el) {
    el.textContent = navigator.onLine ? "● PRONTO PARA USO OFFLINE" : "● SEM INTERNET · MODO OFFLINE";
  }
}

async function iniciar() {
  document.getElementById("dataAtual").textContent =
    new Date().toLocaleDateString("pt-BR", {
      weekday:"long", day:"2-digit", month:"long", year:"numeric"
    });

  window.addEventListener("online", atualizarConexao);
  window.addEventListener("offline", atualizarConexao);
  atualizarConexao();

  try {
    if (!("indexedDB" in window)) throw new Error("Navegador sem suporte ao armazenamento local.");
    await abrirBanco();

    if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
      navigator.serviceWorker.register("./service-worker.js")
        .catch(erro => console.warn("Service Worker:", erro));
    }

    await abrirPagina("inicio");
  } catch (erro) {
    console.error(erro);
    document.getElementById("app").innerHTML =
      `<div class="panel">Não foi possível iniciar o banco de dados deste aparelho. Tente abrir o sistema em um navegador atualizado.</div>`;
  }
}

iniciar();