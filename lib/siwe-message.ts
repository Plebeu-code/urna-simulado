/**
 * Builds the SIWE (Sign-In with Ethereum) message shown to the user in MetaMask.
 * Kept in a lib so it can be imported by both the nonce route and the wallet auth route.
 */
export function buildSignMessage(address: string, nonce: string): string {
  return (
    `Bem-vindo à Urna Simulado!\n\n` +
    `Assine esta mensagem para autenticar sua carteira.\n` +
    `Nenhuma transação será feita.\n\n` +
    `Endereço: ${address}\n` +
    `Nonce: ${nonce}`
  );
}
