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

## Seção Especial: Brasil (Estudo & Notícias)

Ao abrir **Brasil** no menu lateral, o portal exibe um menu superior dividido em:

- **Poder Executivo** (`Notícias` + `Informações Gerais` com Presidência, Esplanada dos Ministérios e conceitos-chave)
- **Poder Legislativo** (`Notícias` + `Informações Gerais` com Câmara, Senado, TCU e funcionamento das leis)
- **Poder Judiciário** (`Notícias` + `Informações Gerais` com composição do STF, STJ, TSE, TST, CNJ e PGR)
- **Porto Alegre** (`Notícias` + `Informações Gerais` com Prefeitura de POA e Governo do RS; fontes prioritárias de cobertura local: **GZH** e **Porto Alegre 24 Horas**)
- **Outras Cidades** (destaques regionais do Brasil)

## Estrutura Política em Todos os Países + Dossiês

- Todos os outros 34 países contam com a aba **Estrutura Política** (`data/paises-politica.json`) com sistema de governo, alinhamento político, presidente/premiê/vice, Legislativo, relação com o Brasil e pontos de atenção para 2027.
- A **Argentina** traz ainda um **Dossiê Aprofundado** com as abas **História & Economia** (linha do tempo + raio-X econômico de 2026) e **Polêmicas de Milei** (embates apresentados com críticas e defesa do governo).

## Como atualizar com novas edições

1. Crie um novo arquivo `data/YYYY-MM-DD.json` seguindo o formato de `data/2026-12-30.json` (para matérias do Brasil, preencha `brazilSection`: `"executivo"`, `"legislativo"`, `"judiciario"`, `"porto-alegre"` ou `"outras-cidades"`).
2. Atualize `data/brasil-info.json` e `data/paises-politica.json` sempre que houver eleições, posses ou trocas de governo.
3. Adicione a nova edição no topo do array `editions` em `data/editions.json`.
4. Faça `git add . && git commit -m "Edição YYYY-MM-DD" && git push` — o GitHub Pages atualiza automaticamente.
