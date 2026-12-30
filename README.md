# PANORAMA — Portal de Notícias Global

Portal pessoal de notícias publicado via **GitHub Pages**, organizado com:

- **CAPA:** principais destaques de todas as regiões + giro rápido por continente.
- **Menu lateral por continente e país:**
  - **América do Sul (todos os 12 países):** Brasil, Argentina, Bolívia, Chile, Colômbia, Equador, Guiana, Paraguai, Peru, Suriname, Uruguai e Venezuela.
  - **América do Norte (relevantes):** Estados Unidos, Canadá e México.
  - **Europa (relevantes):** Alemanha, Espanha, França, Itália, Portugal, Reino Unido, Rússia e Ucrânia.
  - **Ásia (relevantes):** China, Índia, Japão, Coreia do Sul, Israel, Irã e Arábia Saudita.
  - **África (relevantes):** África do Sul, Egito e Nigéria.
  - **Oceania (relevantes):** Austrália e Nova Zelândia.

## Como atualizar com novas edições

1. Crie um novo arquivo `data/YYYY-MM-DD.json` seguindo o mesmo formato de `data/2026-12-30.json`.
2. Adicione a nova edição no topo do array `editions` em `data/editions.json`.
3. Faça `git add . && git commit -m "Edição YYYY-MM-DD" && git push` — o GitHub Pages atualiza automaticamente.
