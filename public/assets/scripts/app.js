const API_URL = 'http://localhost:3000';

document.addEventListener('DOMContentLoaded', () => {
    
    atualizarMenu();

    const path = window.location.pathname;
    if (path.endsWith('index.html') || path.endsWith('/')) {
        carregarHome();
    } else if (path.endsWith('detalhes.html')) {
        carregarDetalhes();
    } else if (path.endsWith('cadastro.html')) {
        verificarAdmin();
        const form = document.getElementById('form-cadastro');
        if (form) form.addEventListener('submit', salvarMusica);
    } else if (path.endsWith('login.html')) {
        configurarLogin();
    } else if (path.endsWith('favoritos.html')) {
        carregarPaginaFavoritos();
    } else if (path.endsWith('graficos.html')) {
        carregarGraficos();
    }
});

function getUsuario() {
    return JSON.parse(sessionStorage.getItem('usuarioLogado'));
}

function atualizarMenu() {
    const nav = document.getElementById('main-nav');
    if (!nav) return;

    const usuario = getUsuario();
    let html = `
        <a href="index.html" class="main-nav-link text-decoration-none mx-2 text-dark fw-bold">Início</a>
        <a href="graficos.html" class="main-nav-link text-decoration-none mx-2 text-dark fw-bold">Estatísticas</a>
    `;

    if (usuario) {
        html += `<a href="favoritos.html" class="main-nav-link text-decoration-none mx-2 text-dark fw-bold">Favoritos</a>`;
        
        if (usuario.admin) {
            html += `<a href="cadastro.html" class="main-nav-link text-decoration-none mx-2 text-primary fw-bold">Cadastrar</a>`;
        }

        html += `
            <span class="ms-3 border-start ps-3">Olá, ${usuario.nome.split(' ')[0]}</span>
            <a href="#" onclick="logout()" class="btn btn-sm btn-outline-danger ms-2">Sair</a>
        `;
    } else {
        html += `<a href="login.html" class="btn btn-sm btn-primary ms-3">Login / Criar Conta</a>`;
    }

    nav.innerHTML = html;
}

function logout() {
    sessionStorage.removeItem('usuarioLogado');
    window.location.href = 'index.html';
}

function verificarAdmin() {
    const usuario = getUsuario();
    if (!usuario || !usuario.admin) {
        alert("Acesso restrito a administradores.");
        window.location.href = 'index.html';
    }
}

function configurarLogin() {
    const formLogin = document.getElementById('form-login');
    const formRegistro = document.getElementById('form-registro');

    if (formLogin) {
        formLogin.addEventListener('submit', async (e) => {
            e.preventDefault();
            const login = document.getElementById('login-usuario').value;
            const senha = document.getElementById('login-senha').value;

            const resp = await fetch(`${API_URL}/usuarios?login=${login}`);
            const users = await resp.json();

            if (users.length > 0 && users[0].senha === senha) {
                sessionStorage.setItem('usuarioLogado', JSON.stringify(users[0]));
                window.location.href = 'index.html';
            } else {
                alert("Usuário ou senha inválidos.");
            }
        });
    }

    if (formRegistro) {
        formRegistro.addEventListener('submit', async (e) => {
            e.preventDefault();
            const novoUser = {
                login: document.getElementById('reg-login').value,
                senha: document.getElementById('reg-senha').value,
                nome: document.getElementById('reg-nome').value,
                email: document.getElementById('reg-email').value,
                admin: false,
                favoritos: []
            };

            await fetch(`${API_URL}/usuarios`, {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify(novoUser)
            });
            alert("Conta criada com sucesso! Faça login.");
            location.reload();
        });
    }
}

let musicasCache = [];

async function carregarHome() {
    const resp = await fetch(`${API_URL}/musicas`);
    musicasCache = await resp.json();

    preencherCarrossel(musicasCache);
    renderizarCards(musicasCache, 'lista-musicas-dinamica');

    const input = document.getElementById('campo-pesquisa');
    if (input) {
        input.addEventListener('input', (e) => {
            const termo = e.target.value.toLowerCase();
            const filtradas = musicasCache.filter(m => 
                m.titulo.toLowerCase().includes(termo) || 
                m.descricao_completa.toLowerCase().includes(termo)
            );
            renderizarCards(filtradas, 'lista-musicas-dinamica');
        });
    }
}

function renderizarCards(lista, containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const usuario = getUsuario();
    let html = '';

    if (lista.length === 0) {
        container.innerHTML = '<p class="text-center">Nenhum item encontrado.</p>';
        return;
    }

    lista.forEach(m => {
        let iconClass = 'bi-heart';
        let btnColor = 'text-dark';
        
        if (usuario && usuario.favoritos.includes(m.id)) {
            iconClass = 'bi-heart-fill';
            btnColor = 'text-danger';
        }

        html += `
            <div class="col-lg-4 col-md-6 mb-4">
                <div class="card shadow-sm h-100 position-relative">
                    <button onclick="toggleFavorito('${m.id}')" 
                            class="btn position-absolute top-0 end-0 m-2 border-0 bg-transparent ${btnColor}" 
                            style="font-size: 1.5rem; z-index: 10;">
                        <i class="bi ${iconClass}"></i>
                    </button>

                    <a href="detalhes.html?id=${m.id}" class="text-decoration-none text-dark d-block h-100">
                        <img src="${m.imagem}" class="card-img-top" alt="${m.titulo}" style="height: 200px; object-fit: cover;">
                        <div class="card-body text-center">
                            <h5 class="card-title">${m.titulo}</h5>
                            <p class="card-text text-muted small">${m.subtitulo}</p>
                        </div>
                    </a>
                </div>
            </div>
        `;
    });

    container.innerHTML = html;
}

async function toggleFavorito(idMusica) {
    const usuario = getUsuario();
    if (!usuario) {
        alert("Faça login para favoritar!");
        window.location.href = 'login.html';
        return;
    }

    idMusica = String(idMusica); 
    
    if (usuario.favoritos.includes(idMusica)) {
        usuario.favoritos = usuario.favoritos.filter(id => id !== idMusica);
    } else {
        usuario.favoritos.push(idMusica);
    }

    await fetch(`${API_URL}/usuarios/${usuario.id}`, {
        method: 'PUT',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(usuario)
    });

    sessionStorage.setItem('usuarioLogado', JSON.stringify(usuario));
    
    if (window.location.pathname.endsWith('favoritos.html')) {
        carregarPaginaFavoritos();
    } else {
        renderizarCards(musicasCache, 'lista-musicas-dinamica');
    }
}

async function carregarPaginaFavoritos() {
    const usuario = getUsuario();
    if (!usuario) {
        window.location.href = 'login.html';
        return;
    }

    const resp = await fetch(`${API_URL}/musicas`);
    const todas = await resp.json();

    const favoritos = todas.filter(m => usuario.favoritos.includes(String(m.id)));
    
    renderizarCards(favoritos, 'lista-favoritos');
}

async function carregarDetalhes() {
    const id = new URLSearchParams(window.location.search).get('id');
    const resp = await fetch(`${API_URL}/musicas/${id}`);
    const m = await resp.json();

    document.getElementById('musica-titulo-pagina').textContent = m.titulo;
    document.getElementById('musica-nome-principal').textContent = m.titulo;
    document.getElementById('musica-subtitulo').textContent = m.subtitulo;
    document.getElementById('musica-descricao-longa').textContent = m.descricao_completa;
    document.getElementById('musica-capa-imagem').src = m.imagem;
    document.getElementById('musica-video-iframe').src = m.link_youtube;
    
    const divLetra = document.getElementById('musica-letra-container');
    if (divLetra) divLetra.innerHTML = m.letra ? m.letra.replace(/\n/g, '<br>') : '';

    const btnExcluir = document.getElementById('btn-excluir');
    const usuario = getUsuario();
    if (btnExcluir) {
        if (usuario && usuario.admin) {
            btnExcluir.onclick = () => excluirMusica(m.id);
        } else {
            btnExcluir.style.display = 'none';
        }
    }
}

async function excluirMusica(id) {
    if (confirm("Deseja realmente excluir?")) {
        await fetch(`${API_URL}/musicas/${id}`, { method: 'DELETE' });
        alert("Excluído!");
        window.location.href = 'index.html';
    }
}

async function salvarMusica(e) {
    e.preventDefault();
    const nova = {
        titulo: document.getElementById('titulo').value,
        subtitulo: document.getElementById('subtitulo').value,
        imagem: document.getElementById('imagem').value,
        link_youtube: document.getElementById('link_youtube').value,
        descricao_completa: document.getElementById('descricao_completa').value,
        letra: document.getElementById('letra').value,
        destaque: document.getElementById('destaque').checked
    };

    await fetch(`${API_URL}/musicas`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(nova)
    });
    alert("Cadastrado com sucesso!");
    window.location.href = 'index.html';
}

function preencherCarrossel(lista) {
    const inner = document.getElementById('carousel-destaques-inner');
    const indicators = document.getElementById('carousel-destaques-indicators');
    if (!inner) return;

    const destaques = lista.filter(m => m.destaque);
    inner.innerHTML = destaques.map((m, i) => `
        <div class="carousel-item ${i === 0 ? 'active' : ''}">
            <a href="detalhes.html?id=${m.id}">
                <img src="${m.imagem}" class="d-block w-100 carousel-image" alt="${m.titulo}">
                <div class="carousel-caption d-none d-md-block">
                    <h5>${m.titulo}</h5>
                </div>
            </a>
        </div>
    `).join('');
    
    indicators.innerHTML = destaques.map((_, i) => 
        `<button type="button" data-bs-target="#carouselDestaques" data-bs-slide-to="${i}" class="${i===0?'active':''}"></button>`
    ).join('');
}

async function carregarGraficos() {
    const resp = await fetch(`${API_URL}/musicas`);
    const musicas = await resp.json();
    const contagem = {};
    musicas.forEach(m => {
        const k = m.subtitulo || "Outros";
        contagem[k] = (contagem[k] || 0) + 1;
    });
    
    const ctx = document.getElementById('graficoTipoMusica');
    if (ctx) {
        new Chart(ctx, {
            type: 'pie',
            data: {
                labels: Object.keys(contagem),
                datasets: [{
                    data: Object.values(contagem),
                    backgroundColor: ['#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0']
                }]
            }
        });
    }
}