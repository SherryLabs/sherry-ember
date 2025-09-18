// app/services/turnkey-auth.ts
import Service from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { TurnkeyClient } from '@turnkey/http';
import { WebauthnStamper } from '@turnkey/webauthn-stamper';
import { createAccount } from '@turnkey/viem';
import { 
  createWalletClient, 
  createPublicClient,
  http, 
  formatEther,
  parseEther,
  isAddress,
  type Hex
} from 'viem';
// Avalanche Fuji Testnet (puedes cambiar a 'avalanche' para mainnet)
import { avalancheFuji } from 'viem/chains';

type BootstrapInfo = {
  baseUrl: string;
  organizationId: string;
  signWith: string; // keyId o wallet account address
  rpId: string;
};

export default class TurnkeyAuthService extends Service {
  @tracked address: `0x${string}` | null = null;

  private tk?: TurnkeyClient;
  private viemAccount?: Awaited<ReturnType<typeof createAccount>>;
  private walletClient?: ReturnType<typeof createWalletClient>;

  // 👇 Por ahora, devuelve datos “fake” en el cliente.
  //    Luego podrás cambiarlo por tu /api/turnkey/bootstrap real.
  private async fetchBootstrap(_email: string): Promise<BootstrapInfo> {
    const rpId = (window.location.hostname === '127.0.0.1')
      ? 'localhost'
      : window.location.hostname; // <- SIEMPRE solo hostname, sin puerto

    return {
      baseUrl: 'https://api.turnkey.com',
      organizationId: '2d252b7a-8602-4e55-91da-0803047cfbc1',
      // ⚠️ En DEV usa un Key ID o Wallet Account Address TUYO para probar:
      signWith: '0xE8626bb0f601c97A3837B3f47dC7310d35CAF931',
      rpId,
    };
  }

  async connect(email: string): Promise<`0x${string}`> {
    const { baseUrl, organizationId, signWith, rpId } = await this.fetchBootstrap(email);

    this.tk = new TurnkeyClient(
      { baseUrl },
      new WebauthnStamper({ rpId })
    );

    this.viemAccount = await createAccount({
      client: this.tk,
      organizationId,
      signWith, // <- Key ID o Wallet Account Address que tenga credencial WebAuthn
    });

    this.walletClient = createWalletClient({
      account: this.viemAccount,
      chain: avalancheFuji, // Cambiado a Avalanche Fuji Testnet
      transport: http('https://api.avax-test.network/ext/bc/C/rpc'), // RPC de Avalanche Fuji
    });

    this.address = this.viemAccount.address as `0x${string}`;
    return this.address!;
  }

  disconnect() {
    this.address = null;
    this.viemAccount = undefined;
    this.walletClient = undefined;
    this.tk = undefined;
  }

  get isConnected() {
    return !!this.address;
  }

  // Getter para que otros servicios puedan acceder al walletClient
  getWalletClient() {
    return this.walletClient;
  }

  getViemAccount() {
    return this.viemAccount;
  }

  /** Get balance in AVAX (string) */
  async getBalance(): Promise<string> {
    if (!this.address) throw new Error('Not connected');
    const publicClient = createPublicClient({ 
      chain: avalancheFuji, 
      transport: http('https://api.avax-test.network/ext/bc/C/rpc')
    });
    const balanceInWei = await publicClient.getBalance({ address: this.address });
    return formatEther(balanceInWei);
  }

  /** Envía AVAX en Avalanche Fuji Testnet */
  async sendAvax(to: string, amountAvax: string): Promise<`0x${string}`> {
    if (!this.walletClient || !this.address || !this.viemAccount) {
      throw new Error('Not connected');
    }

    if (!isAddress(to as Hex)) {
      throw new Error('Invalid destination address');
    }
    const value = parseEther(amountAvax);

    const hash = await this.walletClient.sendTransaction({
      account: this.viemAccount, // Agregar la cuenta explícitamente
      to: to as `0x${string}`,
      value,
      chain: avalancheFuji, // Especificar la cadena
    });

    return hash;
  }

  /** Wait for transaction confirmation */
  async waitForReceipt(hash: `0x${string}`, confirmations = 1) {
    const publicClient = createPublicClient({ 
      chain: avalancheFuji, 
      transport: http('https://api.avax-test.network/ext/bc/C/rpc')
    });
    return publicClient.waitForTransactionReceipt({ 
      hash, 
      confirmations: confirmations // No convertir a BigInt, viem espera number
    });
  }

  // (Opcional) para probar que firmas funcionan
  async signTestMessage(msg = 'hello from ember+turnkey'): Promise<string> {
    if (!this.walletClient) throw new Error('Not connected');
    return this.walletClient.signMessage({ account: this.walletClient.account!, message: msg });
  }
}
