# 007 — Cartão por aproximação: "Não tem pilha, não tem bateria… e funciona"

Status: rascunho · 1min30 · 03/12 19h · Chamada do meio: depois da frase 8

## Roteiro
1. Esse cartão não tem pilha, não tem bateria, não tem tomada. E mesmo assim, ele conversa com a maquininha.
2. Você é um **cartão por aproximação**.
3. Escondido dentro de você, rodeando a borda, tem um fio fininho dando várias voltas. Essa é a sua **antena**.
4. Mas sem bateria, como você liga? Quem te dá energia é a própria maquininha.
5. Ela fica soltando um campo magnético invisível, que vai e volta **13 milhões** de vezes por segundo.
6. Quando você chega perto, esse campo atravessa a sua antena e faz a eletricidade correr no fio. Essa é a sua **indução**.
7. É por isso que você tem que chegar bem perto: uns **4 centímetros**. Mais longe que isso, o campo fica fraco demais pra te acordar.
8. Com essa energia emprestada, acorda o seu **chip**.
9. Mas como você responde, se não tem força nem pra transmitir?
10. Você liga e desliga um pedacinho do seu circuito, bem rápido. A maquininha sente o campo dela tremer, e lê esse tremido como mensagem. Esse é o seu **sinal**.
11. Mas e se alguém copiar os seus dados no ar?
12. Então, a cada compra, o seu chip inventa um código novo, que só vale uma vez. Esse é o seu **código descartável**.
13. Quem copiar, leva um código que já venceu.
14. E tudo isso acontece em menos de **meio segundo**.
15. Se você já sabia, comenta TIM TIM. Se não sabia, comenta APRENDI.
16. Você é um **cartão por aproximação**. Nunca foi carregado… e nunca descarrega.

## Pronúncia (só para o áudio)
- (nenhuma especial; "NFC" não aparece na narração)

## Checagem de fatos
- Cartões contactless (ISO/IEC 14443, EMV Contactless) não têm bateria: são passivos, alimentados pelo campo do leitor.
- Antena: bobina de cobre com várias espiras embutida ao redor da borda do cartão.
- Frequência do leitor: 13,56 MHz (13,56 milhões de ciclos por segundo) → "13 milhões" na narração.
- Energia por indução eletromagnética (acoplamento indutivo entre a bobina do leitor e a do cartão).
- Alcance: a norma permite até ~10 cm, mas na prática EMV fica em ~4 cm ou menos.
- Resposta por modulação de carga (load modulation): o cartão altera a carga do circuito e o leitor percebe a variação no próprio campo; o cartão não "transmite" com energia própria.
- Segurança: cada transação gera um criptograma dinâmico (ARQC) de uso único; dados copiados não servem para nova compra.
- Transação contactless EMV: alvo de ~500 ms ("menos de meio segundo").
- Valor sem senha varia por banco/bandeira (no Brasil, geralmente até R$ 200) — fica fora da narração por não ser número fixo.
