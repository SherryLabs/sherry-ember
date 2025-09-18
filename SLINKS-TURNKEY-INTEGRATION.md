# Integrating Slinks Triggers in Ember.js Applications

**Complete guide for setting up Slinks Web Components in Ember.js projects and building custom adapters for blockchain interactions**

---

## 📋 What is Slinks?

**Slinks** is a Web3 notification system that allows applications to trigger on-chain actions through interactive Web Components. Think of it as a bridge between your web application and blockchain transactions, providing a seamless user experience for Web3 interactions.

### Key Features
- **Web Components**: Framework-agnostic triggers that work in any modern web framework
- **Adapter Pattern**: Pluggable architecture for different wallet providers
- **On-chain Actions**: Execute smart contract calls, transfers, and complex DeFi operations
- **User-friendly UX**: Simplified blockchain interactions for end users

---

## 🚀 Step 1: Installing Slinks in Your Ember Project

### Install Slinks Package
```bash
# Add Slinks to your Ember project
npm install @sherrylinks/slinks

# Or if using a local development version
"@sherrylinks/slinks": "file:../slinks/packages/slinks"
```

### Configure Web Component Support
Since Slinks uses Web Components, you need to ensure Ember can work with them:

```bash
# Install required polyfills for Web3 compatibility
npm install --save-dev buffer process stream-browserify util events
```

### Update `ember-cli-build.js`
```javascript
'use strict';

const EmberApp = require('ember-cli/lib/broccoli/ember-app');

module.exports = function (defaults) {
  const app = new EmberApp(defaults, {
    // Add polyfills for Web3 libraries
    'ember-cli-babel': {
      includePolyfill: true
    }
  });

  // Import necessary polyfills
  app.import('node_modules/buffer/index.js');
  app.import('node_modules/process/browser.js');

  return app.toTree();
};
```

### Define Web Component Types
Create type definitions for TypeScript support:

```typescript
// types/slinks-wc.d.ts
declare module '@sherrylinks/slinks/wc' {
  export function defineSlinksTriggerElement(tagName?: string): void;
}
```

---

## 🔧 Step 2: Creating Ember Components for Slinks

### Understanding the Adapter Pattern
Before diving into implementation, it's important to understand that **Slinks requires an adapter** to communicate with blockchain networks. The adapter acts as a bridge between Slinks triggers and your chosen wallet/authentication provider.

### Create a Slinks Modifier
Ember modifiers are perfect for integrating Web Components. Create this modifier to mount Slinks triggers:

```typescript
// app/modifiers/mount-slinks-trigger.ts
import { modifier } from 'ember-modifier';

type SlinksProps = {
  adapter: any;              // Your custom adapter instance
  url?: string;              // Action URL to trigger
  metadata?: any;            // Additional metadata
  securityState?: 'unknown' | 'verified' | 'malicious';
  stylePreset?: any;         // Custom styling
  enableAnalytics?: boolean; // Enable/disable analytics
  player?: boolean;          // Player mode
  className?: string;        // CSS classes
};

export default modifier((container: Element, [props]: [SlinksProps]) => {
  // Reuse the same Web Component between updates
  let wc = (container as any).__slinksWC as (HTMLElement & any) | undefined;

  if (!wc) {
    // Create the slinks-trigger Web Component
    wc = document.createElement('slinks-trigger') as any;
    (container as any).__slinksWC = wc;
    container.appendChild(wc);
  }

  // Assign properties to the Web Component
  wc.adapter = props.adapter;
  wc.url = props.url;
  wc.metadata = props.metadata;
  wc.securityState = props.securityState ?? (props.metadata ? 'unknown' : undefined);
  wc.stylePreset = props.stylePreset;
  wc.enableAnalytics = !!props.enableAnalytics;
  wc.player = !!props.player;

  // Apply CSS classes
  if (props.className) wc.className = props.className;
});
```

### Create a Host Component
Create a wrapper component to make Slinks easier to use in templates:

```typescript
// app/components/slinks-host.ts
import Component from '@glimmer/component';
import { action } from '@ember/object';

interface Args {
  adapter?: any;
  url?: string;
  enableAnalytics?: boolean;
  player?: boolean;
  className?: string;
  onConnect?: () => void;
  onDisconnect?: () => void;
}

export default class SlinksHostComponent extends Component<Args> {
  @action
  attach(element: HTMLElement) {
    const props = {
      adapter: this.args.adapter,
      url: this.args.url,
      enableAnalytics: this.args.enableAnalytics ?? true,
      player: this.args.player ?? false,
      className: this.args.className,
      onConnect: this.args.onConnect,
      onDisconnect: this.args.onDisconnect
    };
    
    Object.entries(props).forEach(([key, value]) => {
      if (value !== undefined) {
        (element as any)[key] = value;
      }
    });

    console.log('🔗 Slinks trigger configured with props:', props);
  }

  @action
  teardown() {
    console.log('🔚 Slinks trigger unmounted');
  }
}
```

### Template for the Host Component
```handlebars
{{!-- app/components/slinks-host.hbs --}}
<div {{mount-slinks-trigger (hash 
  adapter=@adapter 
  url=@url 
  enableAnalytics=@enableAnalytics
  player=@player
  className=@className
  onConnect=@onConnect
  onDisconnect=@onDisconnect
)}}></div>
```

---

## 🎯 Step 3: Using Slinks in Your Templates

### Basic Usage
Now you can use Slinks triggers in any Ember template:

```handlebars
{{!-- app/templates/example.hbs --}}
<div class="slinks-container">
  <h3>Blockchain Action Trigger</h3>
  
  {{!-- Using the modifier directly --}}
  <div {{mount-slinks-trigger (hash 
    adapter=this.myAdapter 
    url="https://example.com/action"
    enableAnalytics=true 
    className="custom-trigger-style"
  )}}></div>
  
  {{!-- Or using the host component --}}
  <SlinksHost 
    @adapter={{this.myAdapter}}
    @url="https://example.com/send-tokens"
    @enableAnalytics={{true}}
    @className="token-transfer-trigger"
  />
</div>
```

### Controller Setup
```typescript
// app/controllers/example.ts
import Controller from '@ember/controller';
import { service } from '@ember/service';

export default class ExampleController extends Controller {
  @service declare myCustomAdapter: any; // Your adapter service
  
  get myAdapter() {
    return this.myCustomAdapter;
  }
}
```

---

## ⚠️ The Adapter Requirement

**Here's the key point**: Slinks triggers require an **adapter** to function. The adapter is responsible for:

1. **Wallet Connection**: Managing user authentication and wallet connectivity
2. **Transaction Execution**: Sending transactions to the blockchain
3. **Smart Contract Interaction**: Reading from and writing to smart contracts
4. **Network Management**: Handling different blockchain networks

**Without an adapter, Slinks triggers won't work!** They need this bridge to communicate with the blockchain.

---

## 🔨 Step 4: Building Your Custom Adapter

### Why Build a Custom Adapter?
While Slinks may provide some default adapters, you'll often need a custom one to:
- Integrate with your preferred wallet provider (MetaMask, WalletConnect, Turnkey, etc.)
- Support specific blockchain networks
- Implement custom business logic
- Handle your app's authentication flow

### Adapter Interface Requirements
Your adapter must implement these essential methods:

```typescript
interface SlinksAdapter {
  // Connection management
  connect(): Promise<string | null>;
  isConnected(): Promise<boolean>;
  getAddress(): Promise<string>;
  getChainId(): Promise<number>;
  switchChain(chainId: number): Promise<void>;
  
  // Transaction methods
  sendTransaction(params: SendTransactionParams): Promise<{ hash: string }>;
  signMessage(message: string): Promise<string>;
  writeContract(params: WriteContractParams): Promise<{ hash: string }>;
  
  // Read methods
  readContract(params: ReadContractParameters): Promise<any>;
  simulateContract(params: SimulateContractParameters): Promise<any>;
  estimateGas(params: EstimateGasParams): Promise<bigint>;
  
  // Transaction utilities
  waitForTransaction(hash: string, options?: WaitOptions): Promise<TransactionReceipt>;
}
```

---

## 🏗️ Step 5: Implementing a Turnkey Adapter

In this example, we'll build an adapter using **Turnkey** for secure key management and **Viem** for blockchain interactions.

### Install Required Dependencies
```bash
npm install @turnkey/http @turnkey/webauthn-stamper @turnkey/viem viem
```

### Create the Authentication Service
First, create a service to handle Turnkey authentication:

```typescript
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
import { avalancheFuji } from 'viem/chains';

type BootstrapInfo = {
  baseUrl: string;
  organizationId: string;
  signWith: string; // keyId or wallet account address
  rpId: string;
};

export default class TurnkeyAuthService extends Service {
  @tracked address: `0x${string}` | null = null;

  private tk?: TurnkeyClient;
  private viemAccount?: Awaited<ReturnType<typeof createAccount>>;
  private walletClient?: ReturnType<typeof createWalletClient>;

  private async fetchBootstrap(_email: string): Promise<BootstrapInfo> {
    const rpId = (window.location.hostname === '127.0.0.1')
      ? 'localhost'
      : window.location.hostname;

    return {
      baseUrl: 'https://api.turnkey.com',
      organizationId: 'your-organization-id',
      signWith: 'your-wallet-account-address',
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
      signWith,
    });

    this.walletClient = createWalletClient({
      account: this.viemAccount,
      chain: avalancheFuji,
      transport: http('https://api.avax-test.network/ext/bc/C/rpc'),
    });

    this.address = this.viemAccount.address as `0x${string}`;
    return this.address;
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

  getWalletClient() {
    return this.walletClient;
  }

  getViemAccount() {
    return this.viemAccount;
  }
}
```

### Create the Slinks Adapter Service
Now create the main adapter that implements the Slinks interface:

```typescript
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

// Define transaction parameter types
type SendTransactionParams = {
  to?: string;
  value?: bigint;
  data?: string;
  chainId?: number;
  gasLimit?: bigint;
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
  to?: string;
  data?: string;
  value?: bigint;
  chainId: number;
};

export default class SlinksAdapterService extends Service {
  @service declare turnkeyAuth: TurnkeyAuthService;
  
  private chain: Chain = avalancheFuji;
  private transport: Transport = http('https://api.avax-test.network/ext/bc/C/rpc');

  // =============== Connection Management ===============

  async connect(): Promise<string | null> {
    // Uses existing Turnkey authentication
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
    const newChain = [mainnet, avalanche, avalancheFuji].find(c => c.id === chainId) ?? this.chain;
    this.chain = newChain;
  }

  // =============== Transaction Methods ===============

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

  // =============== Read Methods ===============

  async readContract(params: ReadContractParameters): Promise<any> {
    const publicClient = createPublicClient({ 
      chain: this.chain, 
      transport: this.transport 
    });
    return publicClient.readContract(params as any);
  }

  async simulateContract(
    params: SimulateContractParameters & { account?: string },
  ): Promise<SimulateContractReturnType> {
    if (!this.turnkeyAuth.isConnected) {
      throw new Error('Turnkey is not connected');
    }
    
    const publicClient = createPublicClient({ 
      chain: this.chain, 
      transport: this.transport 
    });
    const address = this.turnkeyAuth.address;

    return publicClient.simulateContract({
      ...(params as any),
      account: address as `0x${string}`,
    });
  }

  async estimateGas(params: ExtendedEstimateGasParams): Promise<bigint> {
    const publicClient = createPublicClient({ 
      chain: this.chain, 
      transport: this.transport 
    });

    const from = this.turnkeyAuth.isConnected ? this.turnkeyAuth.address : undefined;

    return publicClient.estimateGas({
      from: from as `0x${string}` | undefined,
      to: params.to as `0x${string}` | undefined,
      data: params.data as Hex | undefined,
      value: params.value,
    } as any);
  }

  // =============== Transaction Utilities ===============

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

    const publicClient = createPublicClient({ 
      chain: chosenChain, 
      transport: this.transport 
    });

    const receipt = await publicClient.waitForTransactionReceipt({
      hash,
      confirmations: BigInt(options?.minConfirmations ?? 1),
    } as any);

    return receipt as TransactionReceipt;
  }
}
```

---

## 📱 Step 6: Putting It All Together

### Complete Implementation Example
Here's how to wire everything together in a complete Ember route/controller:

```typescript
// app/controllers/blockchain-demo.ts
import Controller from '@ember/controller';
import { service } from '@ember/service';
import { action } from '@ember/object';
import { tracked } from '@glimmer/tracking';

export default class BlockchainDemoController extends Controller {
  @service declare turnkeyAuth: TurnkeyAuthService;
  @service declare slinksAdapter: SlinksAdapterService;
  
  @tracked isConnecting = false;
  @tracked error: string | null = null;

  get isConnected() {
    return this.turnkeyAuth.isConnected;
  }

  get userAddress() {
    return this.turnkeyAuth.address;
  }

  @action
  async connectWallet() {
    this.isConnecting = true;
    this.error = null;

    try {
      // Connect with Turnkey first
      await this.turnkeyAuth.connect('user@example.com');
      console.log('✅ Wallet connected:', this.userAddress);
    } catch (error) {
      console.error('❌ Connection failed:', error);
      this.error = error.message;
    } finally {
      this.isConnecting = false;
    }
  }

  @action
  disconnect() {
    this.turnkeyAuth.disconnect();
    console.log('🔌 Wallet disconnected');
  }
}
```

### Template Implementation
```handlebars
{{!-- app/templates/blockchain-demo.hbs --}}
<div class="demo-container">
  <h1>Slinks + Turnkey Demo</h1>

  {{#if this.isConnected}}
    <div class="wallet-status">
      <h3>✅ Wallet Connected</h3>
      <p>Address: <code>{{this.userAddress}}</code></p>
      <button type="button" {{on "click" this.disconnect}}>
        Disconnect
      </button>
    </div>

    <div class="slinks-actions">
      <h3>Available Actions</h3>
      
      {{!-- Send AVAX Trigger --}}
      <div class="action-card">
        <h4>Send AVAX</h4>
        <SlinksHost 
          @adapter={{this.slinksAdapter}}
          @url="https://example.com/send-avax"
          @enableAnalytics={{true}}
          @className="send-avax-trigger"
        />
      </div>

      {{!-- Smart Contract Interaction --}}
      <div class="action-card">
        <h4>Contract Interaction</h4>
        <div {{mount-slinks-trigger (hash 
          adapter=this.slinksAdapter 
          url="https://example.com/contract-call"
          enableAnalytics=true 
          className="contract-trigger"
        )}}></div>
      </div>
    </div>

  {{else}}
    <div class="connect-section">
      <h3>Connect Your Wallet</h3>
      <p>Connect with Turnkey to start using blockchain actions</p>
      
      <button 
        type="button" 
        disabled={{this.isConnecting}} 
        {{on "click" this.connectWallet}}
        class="connect-button"
      >
        {{if this.isConnecting "🔄 Connecting..." "🚀 Connect with Turnkey"}}
      </button>

      {{#if this.error}}
        <div class="error-message">
          ❌ {{this.error}}
        </div>
      {{/if}}
    </div>
  {{/if}}
</div>
```

---

## 🔐 Security and Configuration

### Environment Variables
```bash
# .env
TURNKEY_ORGANIZATION_ID=your-organization-id
TURNKEY_BASE_URL=https://api.turnkey.com
AVALANCHE_RPC_URL=https://api.avax-test.network/ext/bc/C/rpc
```

### Production Configuration
```javascript
// config/environment.js
if (environment === 'production') {
  ENV.turnkey = {
    baseUrl: process.env.TURNKEY_BASE_URL,
    organizationId: process.env.TURNKEY_ORGANIZATION_ID,
  };
}
```

---

## 🧪 Testing Your Integration

### Development Commands
```bash
# Start development server
npm run start

# Run tests
npm run test

# Lint and type checking
npm run lint
npm run lint:types
```

### Testing Slinks Triggers
1. **Connect Wallet**: Test the Turnkey authentication flow
2. **Trigger Actions**: Click on Slinks triggers to verify they work
3. **Monitor Transactions**: Check that transactions are sent to the blockchain
4. **Error Handling**: Test disconnection and error scenarios

---

## 🚀 Advanced Customization

### Custom Styling
```css
/* Custom styles for Slinks triggers */
.send-avax-trigger {
  background: linear-gradient(45deg, #e84142, #ff6b6b);
  border-radius: 12px;
  padding: 16px;
}

.contract-trigger {
  background: linear-gradient(45deg, #4ecdc4, #44a08d);
  border-radius: 8px;
}
```

### Multiple Network Support
```typescript
// Extend your adapter to support multiple networks
async switchToMainnet() {
  await this.slinksAdapter.switchChain(43114); // Avalanche Mainnet
}

async switchToTestnet() {
  await this.slinksAdapter.switchChain(43113); // Avalanche Fuji
}
```

---

## 📚 Summary

You now have a complete Slinks integration in your Ember.js application! Here's what you've accomplished:

1. ✅ **Installed Slinks** in your Ember project with proper Web3 polyfills
2. ✅ **Created Ember components** (modifiers and host components) to work with Slinks
3. ✅ **Built a custom adapter** using Turnkey for secure wallet management
4. ✅ **Implemented the complete flow** from authentication to transaction execution
5. ✅ **Added proper error handling** and user experience considerations

### Key Takeaways
- **Slinks requires an adapter** - it's not optional, it's essential
- **Ember modifiers** are perfect for integrating Web Components
- **Turnkey + Viem** provides a robust foundation for Web3 interactions
- **Proper error handling** is crucial for a good user experience

Your users can now interact with blockchain networks directly from your Ember application through intuitive Slinks triggers, all backed by secure Turnkey authentication!