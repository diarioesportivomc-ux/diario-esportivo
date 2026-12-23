# Diário Esportivo (PWA)

## Arquivos
index.html, manifest.webmanifest, sw.js, icon-192.png, icon-512.png. Suba todos na raiz do repositório.

## 1. GitHub Pages
Repositório > Settings > Pages > Branch `main`, pasta `/ (root)`. Anote o endereço, ex.: `https://SEU-USUARIO.github.io/diario-esportivo`.

## 2. Google Cloud (uma vez)
1. https://console.cloud.google.com > criar projeto.
2. APIs e serviços > Biblioteca: ativar **Google Sheets API** e **Google Drive API**.
3. Tela de consentimento OAuth: tipo Externo, preencher nome e e-mail. Em Usuários de teste, adicionar os e-mails que vão usar o app (até 100).
4. Credenciais > Criar credenciais > ID do cliente OAuth > **Aplicativo da Web**.
   Origens JavaScript autorizadas: `https://SEU-USUARIO.github.io` (só o domínio, sem a pasta).
5. Copiar o Client ID.

## 3. Client ID no app
Opção A: em `index.html`, preencher `const CLIENT_ID_PADRAO='...apps.googleusercontent.com';` antes de subir.
Opção B: colar o Client ID na tela de login do app (fica salvo no aparelho).

## 4. Controle de acesso por e-mail (Jogador e Time)
Enquanto `ACESSO_URL` estiver vazio no `index.html`, o controle fica desligado e os dois modos aparecem para todos.
1. Crie uma planilha nova no seu Drive, só sua. Ex.: "Diário Esportivo - Acessos".
2. Extensões > Apps Script. Apague o conteúdo e cole o arquivo `controle-acesso/Codigo.gs`.
3. Preencha `CLIENT_ID` com o mesmo Client ID do app e salve.
4. Execute a função `configurar` uma vez e autorize. Ela cria a aba "Acessos".
5. Implantar > Nova implantação > App da Web. Executar como: **Eu**. Quem pode acessar: **Qualquer pessoa**.
6. Copie o endereço que termina em `/exec` e cole em `const ACESSO_URL='...'` no `index.html`. Suba o arquivo.

Uso: marque Jogador, Time ou os dois na linha do e-mail. Quem entra pela primeira vez aparece sozinho na lista, desmarcado. Ao desmarcar, o acesso cai na próxima conferência (até 10 minutos de uso com internet). Sem internet, vale a última liberação por 7 dias.

O controle decide quem usa o app. Os dados de cada pessoa ficam no Drive dela, então liberar um e-mail não dá acesso aos dados de ninguém.

## Modos
- **Jogador**: planilha "Diário Esportivo". Jogos, notas, treinos, metas e custos.
- **Time**: planilha "Diário Esportivo Time". Elenco, jogos, participações, presenças e metas.
- Trocar de modo: aba Atleta ou Time > Modo de uso.

## Ligação entre Time e Jogador
Usa o mesmo script do controle de acesso, então precisa da seção 4 configurada.
1. Em Acessos, marque Time para o técnico e Jogador para o atleta.
2. No modo Time, abra o atleta no elenco e informe o e-mail que ele usa para entrar no app.
3. O jogador vê em Início e em "Meu time": calendário, aviso do técnico, resultados, dias de treino, a própria presença e os próprios números. Ele pode responder "Vou" ou "Não vou" e trazer jogos e treinos para o diário dele.

O que o time envia fica guardado nas abas "Publicações" e "Respostas" da planilha de acessos, ou seja, no Drive de quem administra o app. Telefones, responsáveis, observações, avaliações de treino e números dos colegas não são enviados. Ao tirar o e-mail do atleta, o envio para ele para na próxima sincronização do time. O que ele já trouxe para o diário continua com ele.

## Funcionamento
- Usuário novo começa zerado. O primeiro login cria no Drive dele a planilha "Diário Esportivo".
- Cada alteração é salva no aparelho e depois mesclada com a planilha. Dois aparelhos podem registrar jogos sem apagar um ao outro. Se os dois mudarem o mesmo campo do mesmo jogo, vale o último a sincronizar.
- Edições feitas direto na planilha entram na próxima sincronização. Mantenha a primeira linha, a coluna ID e a linha "Controle (não editar)" da aba Cadastro.
- Sair da conta apaga os dados do aparelho. Eles continuam na planilha.
- Fotos especiais enviadas pelo app vão para a pasta "Diário Esportivo - Fotos" no Drive.
- Permissão `drive.file`: o app só acessa os arquivos que ele mesmo criou.
- O acesso do Google vale 1 hora. Depois disso, a barra no topo mostra "Toque para reconectar".

## Convite
Atleta > Convidar alguém. O link já leva o Client ID. Com o projeto do Google Cloud em modo de teste, o e-mail do convidado precisa estar em Usuários de teste.

## Backup
Atleta > Conta e dados > Exportar ou Importar dados (JSON). Não suba arquivos de backup para o repositório.

## Instalar no celular
Android (Chrome): menu > Instalar app. iPhone (Safari): Compartilhar > Adicionar à Tela de Início.
