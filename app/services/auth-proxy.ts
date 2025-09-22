import Service from '@ember/service';
import ENV from 'sherry-ember/config/environment';

const BASE = 'https://authproxy.turnkey.com';

type OtpInitBody = {
  otpType: 'OTP_TYPE_EMAIL' | 'OTP_TYPE_SMS';
  contact: string;
};

type OtpVerifyBody = {
  otpId: string;
  otpCode: string;
};

type OtpLoginBody = {
  verificationToken: string;
  publicKey: string;
};

type OauthLoginBody = {
  oidcToken: string;
  publicKey: string;
  invalidateExisting?: boolean;
};

export default class AuthProxyService extends Service {
  private get headers(): HeadersInit {
   
    return {
      'content-type': 'application/json',
      'X-Auth-Proxy-Config-Id': '3eff4230-cc43-404c-ad60-1bbf65af346c',
    };
  }

  async signup(email: string): Promise<string> {
    const randomId = Math.random().toString(36).substring(2, 15);
    const body: any = {
      userName: email || `user_${randomId}`,
      organizationName: email ? `user-${email}` : `org_${randomId}`,
      ...(email && { userEmail: email }),
      apiKeys: [],
      authenticators: [],
      oauthProviders: []
    };

    const res = await fetch(`${BASE}/v1/signup`, {
      method: 'POST',
      headers: this.headers,
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const err = await res.text();
      throw new Error(`AuthProxy signup failed: ${res.status} ${err}`);
    }

    const data = await res.json();
    console.log('Signup response:', data);
    
    const orgId = data.organizationId || data.subOrganizationId || data.subOrgId || data.id;
    if (!orgId) {
      console.error('Unexpected signup response structure:', data);
      throw new Error('Failed to get organization ID from signup response');
    }
    
    return orgId as string;
  }

  async getAccountByEmail(email: string): Promise<string> {
    const res = await fetch(`${BASE}/v1/account`, {
      method: 'POST',
      headers: this.headers,
      body: JSON.stringify({ filterType: 'EMAIL', filterValue: email }),
    });

    if (!res.ok) {
      const err = await res.text();
      throw new Error(`AuthProxy account lookup failed: ${res.status} ${err}`);
    }

    const data = await res.json();
    console.log('Account lookup response:', data);
    
    if (!data || Object.keys(data).length === 0) {
      throw new Error('User not found');
    }
    
    const orgId = data.organizationId || data.subOrganizationId || data.subOrgId || data.id;
    if (!orgId) {
      console.error('Unexpected account response structure:', data);
      throw new Error('User not found or invalid response');
    }
    
    return orgId as string;
  }

  async getWalletKitConfig(): Promise<any> {
    const res = await fetch(`${BASE}/v1/wallet_kit_config`, {
      method: 'POST',
      headers: this.headers,
      body: JSON.stringify({}),
    });

    if (!res.ok) {
      const err = await res.text();
      throw new Error(`wallet_kit_config failed: ${res.status} ${err}`);
    }

    return res.json();
  }

  async initOtp(email: string): Promise<string> {
    const body: OtpInitBody = {
      otpType: 'OTP_TYPE_EMAIL',
      contact: email,
    };

    const res = await fetch(`${BASE}/v1/otp_init`, {
      method: 'POST',
      headers: this.headers,
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const err = await res.text();
      throw new Error(`OTP init failed: ${res.status} ${err}`);
    }

    const data = await res.json();
    return data.otpId as string;
  }

  async verifyOtp(otpId: string, otpCode: string): Promise<string> {
    const body: OtpVerifyBody = {
      otpId,
      otpCode,
    };

    console.log('Verifying OTP with:', { otpId, otpCode: otpCode.substring(0,2) + '****' });

    const res = await fetch(`${BASE}/v1/otp_verify`, {
      method: 'POST',
      headers: this.headers,
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const err = await res.text();
      console.error('OTP verify error response:', err);
      throw new Error(`OTP verify failed: ${res.status} ${err}`);
    }

    const data = await res.json();
    console.log('OTP verify success, token received');
    return data.verificationToken as string;
  }

  async otpLogin(verificationToken: string, publicKey: string): Promise<string> {
    const body: OtpLoginBody = {
      verificationToken,
      publicKey,
    };

    const res = await fetch(`${BASE}/v1/otp_login`, {
      method: 'POST',
      headers: this.headers,
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const err = await res.text();
      throw new Error(`OTP login failed: ${res.status} ${err}`);
    }

    const data = await res.json();
    return data.session as string;
  }

  async oauthLogin(oidcToken: string, publicKey: string): Promise<string> {
    const body: OauthLoginBody = {
      oidcToken,
      publicKey,
      invalidateExisting: false,
    };

    const res = await fetch(`${BASE}/v1/oauth_login`, {
      method: 'POST',
      headers: this.headers,
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const err = await res.text();
      throw new Error(`OAuth login failed: ${res.status} ${err}`);
    }

    const data = await res.json();
    return data.session as string;
  }

  async signupWithEmail(email: string, verificationToken: string): Promise<string> {
    const body: any = {
      userName: email,
      organizationName: `user-${email}`,
      userEmail: email,
      verificationToken: verificationToken,
      apiKeys: [],
      authenticators: [],
      oauthProviders: []
    };

    const res = await fetch(`${BASE}/v1/signup`, {
      method: 'POST', 
      headers: this.headers,
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const err = await res.text();
      throw new Error(`AuthProxy signup with email failed: ${res.status} ${err}`);
    }

    const data = await res.json();
    console.log('Signup with email response:', data);
    
    const orgId = data.organizationId || data.subOrganizationId || data.subOrgId || data.id;
    if (!orgId) {
      console.error('Unexpected signup response structure:', data);
      throw new Error('Failed to get organization ID from signup response');
    }
    
    return orgId as string;
  }
}
