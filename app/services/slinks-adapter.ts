// app/services/slinks-adapter.ts
import Service, { inject as service } from '@ember/service';
import {
  createWalletClient,
  createPublicClient,
  http,
  type Transport,
  type Hex,
  type Chain,
} from 'viem';
import { mainnet, avalancheFuji, avalanche } from 'viem/chains';
import type {
  ReadContractParameters,
  SimulateContractParameters,
  SimulateContractReturnType,
  TransactionReceipt,
} from 'viem';
import TurnkeyAuthService from './turnkey-auth';

// Tipos mínimos alineados a tu SherryAdapter
type SendTransactionParams = {
  to?: string;          // viem espera Hex; castearemos
  value?: bigint;
  data?: string;        // idem
  chainId?: number;
  gasLimit?: bigint;    // si lo usas
};

type WriteContractParams = {
  address: string;
  abi: any[];
  functionName: string;
  args: any[];
  value?: bigint;
  data?: string;
  chainId?: number;
};

type ExtendedEstimateGasParams = {
  // puedes extender según lo que realmente uses
  to?: string;
  data?: string;
  value?: bigint;
  chainId: number;
};

export default class SlinksAdapterService extends Service {
  @service declare turnkeyAuth: TurnkeyAuthService;
  
  private chain: Chain = avalancheFuji;        // ⬅️ Cambiado a Avalanche Fuji
  private transport: Transport = http('https://api.avax-test.network/ext/bc/C/rpc'); // RPC de Avalanche

  // =============== Conexión / Identidad ===============

  async connect(): Promise<string | null> {
    // Usa la conexión existente de turnkey-auth
    if (!this.turnkeyAuth.isConnected) {
      throw new Error('You must first connect with Turnkey using turnkeyAuth.connect()');
    }
    
    return this.turnkeyAuth.address;
  }

  async isConnected(): Promise<boolean> {
    return this.turnkeyAuth.isConnected;
  }

  async getAddress(): Promise<string> {
    if (!this.turnkeyAuth.isConnected) {
      throw new Error('Turnkey is not connected');
    }
    return this.turnkeyAuth.address!;
  }

  async getChainId(): Promise<number> {
    return this.chain.id;
  }

  async switchChain(chainId: number): Promise<void> {
    const next = [mainnet, avalanche, avalancheFuji].find(c => c.id === chainId) ?? this.chain;
    this.chain = next;

    // Note: Chain switching is handled by the shared turnkey-auth service
    // The wallet client will use the new chain when accessed through turnkeyAuth
  }

  // =================== Firmas / TX ===================

  async signMessage(message: string): Promise<string> {
    if (!this.turnkeyAuth.isConnected) {
      throw new Error('Turnkey is not connected');
    }
    
    const walletClient = this.turnkeyAuth.getWalletClient();
    const account = this.turnkeyAuth.getViemAccount();
    
    if (!walletClient || !account) {
      throw new Error('WalletClient or Account not available');
    }
    
    return walletClient.signMessage({
      account,
      message,
    });
  }

  async sendTransaction(params: SendTransactionParams): Promise<{ hash: string }> {
    if (!this.turnkeyAuth.isConnected) {
      throw new Error('Turnkey is not connected');
    }

    const walletClient = this.turnkeyAuth.getWalletClient();
    const account = this.turnkeyAuth.getViemAccount();
    
    if (!walletClient || !account) {
      throw new Error('WalletClient or Account not available');
    }

    const hash = await walletClient.sendTransaction({
      account,
      to: params.to as Hex | undefined,
      data: params.data as Hex | undefined,
      value: params.value,
      chain: this.chain,
    } as any);

    return { hash };
  }

  async writeContract(params: WriteContractParams): Promise<{ hash: string }> {
    if (!this.turnkeyAuth.isConnected) {
      throw new Error('Turnkey is not connected');
    }

    const walletClient = this.turnkeyAuth.getWalletClient();
    const account = this.turnkeyAuth.getViemAccount();
    
    if (!walletClient || !account) {
      throw new Error('WalletClient or Account not available');
    }

    const hash = await walletClient.writeContract({
      account,
      address: params.address as `0x${string}`,
      abi: params.abi,
      functionName: params.functionName,
      args: params.args,
      value: params.value,
      chain: this.chain,
    } as any);

    return { hash };
  }

  async sendDeserializedTransaction(data: any): Promise<{ hash: string }> {
    if (!this.turnkeyAuth.isConnected) {
      throw new Error('Turnkey is not connected');
    }

    const walletClient = this.turnkeyAuth.getWalletClient();
    const account = this.turnkeyAuth.getViemAccount();
    
    if (!walletClient || !account) {
      throw new Error('WalletClient or Account not available');
    }

    const hash = await walletClient.sendTransaction({
      account,
      ...data,
      chain: this.chain,
    });
    return { hash };
  }

  // =================== Lecturas / Simulaciones ===================

  async readContract(params: ReadContractParameters): Promise<any> {
    const publicClient = createPublicClient({ chain: this.chain, transport: this.transport });
    return publicClient.readContract(params as any);
  }

  async simulateContract(
    params: SimulateContractParameters & { account?: string },
  ): Promise<SimulateContractReturnType> {
    if (!this.turnkeyAuth.isConnected) {
      throw new Error('Turnkey is not connected');
    }
    
    const publicClient = createPublicClient({ chain: this.chain, transport: this.transport });
    const address = this.turnkeyAuth.address;

    return publicClient.simulateContract({
      ...(params as any),
      account: address as `0x${string}`,
    });
  }

  async estimateGas(params: ExtendedEstimateGasParams): Promise<bigint> {
    const publicClient = createPublicClient({ chain: this.chain, transport: this.transport });

    // For estimateGas we can use the address if available
    const from = this.turnkeyAuth.isConnected ? this.turnkeyAuth.address : undefined;

    return publicClient.estimateGas({
      from: from as `0x${string}` | undefined,
      to: params.to as `0x${string}` | undefined,
      data: params.data as Hex | undefined,
      value: params.value,
    } as any);
  }

  // =================== Esperar confirmaciones ===================

  async waitForTransaction(
    hash: `0x${string}`,
    options?: {
      minConfirmations?: number;
      timeoutMs?: number;
      pollingIntervalMs?: number;
      chainId?: number;
      onProgress?: (confirmations: bigint) => void;
    },
  ): Promise<TransactionReceipt> {
    const chosenChain =
      options?.chainId
        ? [mainnet, avalanche, avalancheFuji].find(c => c.id === options.chainId) ?? this.chain
        : this.chain;

    const publicClient = createPublicClient({ chain: chosenChain, transport: this.transport });

    // viem expone esta API desde el publicClient:
    const receipt = await publicClient.waitForTransactionReceipt({
      hash,
      confirmations: BigInt(options?.minConfirmations ?? 1),
      // pollingInterval: options?.pollingIntervalMs, // si quieres
      // timeout: options?.timeoutMs,                // si quieres
    } as any);

    // Si quieres reportar progreso manual, aquí podrías hacer un loop con getTransactionConfirmations()
    // y llamar options?.onProgress?.(n) antes de devolver.

    return receipt as TransactionReceipt;
  }
}
