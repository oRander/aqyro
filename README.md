# AQYRO

Rede social pra quem joga o que ninguém joga. Comprou Ranch Simulator e nenhum amigo tem? Aqui você acha alguém pra jogar junto: coop de fazenda, terror de madrugada, simulador de caminhão, sobrevivência. O foco não é ranqueada, é companhia.

- **Catálogo aberto:** vem com jogos coop, indies e simuladores, e qualquer pessoa adiciona o jogo que estiver faltando
- **Feed com abas:** *Para você*, *Seguindo*, *Bora jogar* e uma aba para cada jogo seu
- **Bora jogar:** post chamando gente, com quantas pessoas, quando e onde (PC, console, horário) e botão "Eu topo"
- **Comunidades:** abertas por jogo ou grupos de amigos privados, que funcionam com link de convite
- **Reputação:** jogadores se avaliam de 1 a 5 em *É de boa*, *Ensina bem*, *Joga bem* e *Comunicativo*. Média de 4 ou mais vira selo no perfil
- **Perfis:** jogador (sem pressa, gosto de desafio ou depende do dia; procurando parceiro), influenciador (streamer, criador, pro player) e comercial (notícias, lojas, apostas com aviso de +18)
- **Busca de jogadores** por jogo, estilo, tipo de perfil e quem procura parceiro

## Stack: 100% Firebase, no plano gratuito

| Parte | Tecnologia |
|---|---|
| Frontend | Angular 22 (standalone, signals, zoneless), CSS próprio |
| Login | Firebase Authentication (Google) |
| Banco | Cloud Firestore |
| Segurança | Regras do Firestore (`firestore.rules`), testadas contra o emulador |
| Hospedagem | Firebase Hosting |

O plano gratuito (Spark) não tem Cloud Functions, então **não há backend próprio**: o app fala direto com o Firestore, e todas as permissões ficam em `firestore.rules`. Exemplos do que as regras garantem:

- só membros leem e postam em grupos privados
- ninguém posta com o nome, @ ou selo de verificado de outra pessoa
- @ único (reservado em `handles/`)
- curtir só adiciona ou remove o próprio uid
- avaliações de 1 a 5, uma por pessoa, sem autoavaliação e sem avaliar perfil comercial
- contadores de membros só mudam junto com a entrada ou saída real
- o selo de verificado só é dado pelo console
- jogos adicionados ao catálogo não podem ser editados nem apagados, e só aceitam cores da paleta

Os números do perfil (seguidores, posts, médias das avaliações) vêm de **agregações do Firestore** (`count` e `average`), sem contadores que alguém poderia manipular.

## Rodando local (sem criar projeto no Firebase)

Pré-requisitos: Node 20+ e Java 11+ (os emuladores do Firebase precisam de Java).

```bash
npm install

# terminal 1: emuladores de Auth e Firestore (painel em http://localhost:4000)
npm run emulators

# terminal 2: dados de exemplo (11 perfis, 5 comunidades, posts e avaliações) e o app
npm run seed
npm start
```

Abra http://localhost:4200 e entre como qualquer perfil de exemplo. O botão do Google, no emulador, abre uma tela de teste para criar uma conta falsa e passar pelo cadastro.

Os emuladores começam vazios toda vez que são ligados, então rode `npm run seed` de novo depois de reiniciar.

Para testar as regras de segurança (34 cenários, com o emulador ligado e o seed feito):

```bash
npm run test:rules
```

## Publicando de graça

1. Em https://console.firebase.google.com, crie um projeto. O plano **Spark (gratuito)** já basta.
2. **Authentication → Método de login → Google → Ativar.**
3. **Firestore Database → Criar banco de dados** (modo produção, região `southamerica-east1`).
4. **Configurações do projeto → Seus apps → Web (`</>`)**: registre o app e copie o `firebaseConfig` para `src/app/core/firebase.config.ts`, no lugar dos valores `demo-...`.
5. Em `.firebaserc`, troque `demo-aqyro` pelo ID do seu projeto.
6. Faça login no Firebase CLI e publique:

```bash
npx firebase login
npm run deploy      # build + regras + índices + hosting
```

O site fica em `https://SEU-PROJETO.web.app`. O domínio já vem autorizado para o login com Google.

Para dar o selo de verificado a um perfil: no console, abra **Firestore → users → (perfil)** e mude `verified` para `true`.

## Estrutura

```
firestore.rules          regras de segurança (o "backend")
firestore.indexes.json   índices das consultas do feed
scripts/seed.mjs         dados de exemplo para o emulador
scripts/test-rules.mjs   testes das regras
src/app
├── core/     Firebase, serviço de dados, login, guards, modelos
├── shared/   post, composer, avatar, avaliações...
├── shell/    layout (menu, sugestões, comunidades)
└── pages/    feed, jogo, jogadores, comunidades, perfil, post
```

### Coleções no Firestore

| Coleção | Conteúdo |
|---|---|
| `users/{uid}` | perfil, jogos, estilo, tipo de conta |
| `handles/{@}` | reserva do @ único → `{ uid }` |
| `posts/{id}` | posts, "bora jogar" (`kind: LFG`) e respostas (`isReply`), curtidas em `likedBy` |
| `games/{slug}` | jogos adicionados pela comunidade (os curados ficam em `src/app/core/games.ts`) |
| `follows/{seguidor_seguido}` | quem segue quem |
| `ratings/{avaliador_avaliado}` | avaliações de 1 a 5 |
| `communities/{slug}` + `members/{uid}` | comunidades e membros |

## Limites do plano gratuito

50 mil leituras e 20 mil gravações por dia no Firestore, e 10 GB de hosting. Para um projeto pessoal ou de portfólio, sobra. Se passar disso, o Firebase só bloqueia até o dia seguinte; nada é cobrado.

## Próximos passos

- Notificações (curtidas, respostas, novos seguidores)
- Moderação (denunciar, aprovar entrada em grupo privado)
- Upload de imagens e clipes (o Cloud Storage exige o plano Blaze)
- Chat no grupo do "bora jogar"
