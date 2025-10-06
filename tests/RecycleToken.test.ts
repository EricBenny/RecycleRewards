import { describe, it, expect, beforeEach } from 'vitest';
import { ClarityValue, stringUtf8CV, uintCV, principalCV } from '@stacks/transactions';

const ERR_NOT_AUTHORIZED = 100;
const ERR_INVALID_AMOUNT = 101;
const ERR_INSUFFICIENT_BALANCE = 102;
const ERR_INVALID_RECIPIENT = 103;
const ERR_INVALID_MINTER = 104;
const ERR_MAX_SUPPLY_EXCEEDED = 105;
const ERR_INVALID_ORACLE = 106;
const ERR_MINT_PAUSED = 109;
const ERR_INVALID_BURN = 108;

interface Balances {
  [key: string]: number;
}

interface Allowances {
  [key: string]: number;
}

interface Result<T> {
  ok: boolean;
  value: T;
}

class RecycleTokenMock {
  state: {
    tokenName: string;
    tokenSymbol: string;
    tokenDecimals: number;
    totalSupply: number;
    maxSupply: number;
    mintPaused: boolean;
    minterAddress: string | null;
    oracleAddress: string | null;
    tokenUri: string | null;
    balances: Balances;
    allowances: Allowances;
  } = {
    tokenName: 'RecycleToken',
    tokenSymbol: 'RT',
    tokenDecimals: 6,
    totalSupply: 0,
    maxSupply: 1000000000000,
    mintPaused: true,
    minterAddress: null,
    oracleAddress: null,
    tokenUri: null,
    balances: {},
    allowances: {},
  };
  caller: string = 'ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM';
  ftEvents: Array<{ type: string; amount: number; sender?: string; recipient?: string }> = [];

  constructor() {
    this.reset();
  }

  reset() {
    this.state = {
      tokenName: 'RecycleToken',
      tokenSymbol: 'RT',
      tokenDecimals: 6,
      totalSupply: 0,
      maxSupply: 1000000000000,
      mintPaused: true,
      minterAddress: null,
      oracleAddress: null,
      tokenUri: null,
      balances: {},
      allowances: {},
    };
    this.caller = 'ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM';
    this.ftEvents = [];
  }

  getName(): Result<string> {
    return { ok: true, value: this.state.tokenName };
  }

  getSymbol(): Result<string> {
    return { ok: true, value: this.state.tokenSymbol };
  }

  getDecimals(): Result<number> {
    return { ok: true, value: this.state.tokenDecimals };
  }

  getTotalSupply(): Result<number> {
    return { ok: true, value: this.state.totalSupply };
  }

  getMaxSupply(): Result<number> {
    return { ok: true, value: this.state.maxSupply };
  }

  getBalance(account: string): Result<number> {
    return { ok: true, value: this.state.balances[account] || 0 };
  }

  getAllowance(owner: string, spender: string): Result<number> {
    return { ok: true, value: this.state.allowances[`${owner}:${spender}`] || 0 };
  }

  getTokenUri(): Result<string | null> {
    return { ok: true, value: this.state.tokenUri };
  }

  isMintPaused(): Result<boolean> {
    return { ok: true, value: this.state.mintPaused };
  }

  getMinter(): Result<string | null> {
    return { ok: true, value: this.state.minterAddress };
  }

  getOracle(): Result<string | null> {
    return { ok: true, value: this.state.oracleAddress };
  }

  setMinter(newMinter: string): Result<boolean> {
    if (newMinter === 'SP000000000000000000002Q6VF78') {
      return { ok: false, value: false };
    }
    if (this.state.minterAddress !== this.caller) {
      return { ok: false, value: false };
    }
    this.state.minterAddress = newMinter;
    return { ok: true, value: true };
  }

  setOracle(newOracle: string): Result<boolean> {
    if (newOracle === 'SP000000000000000000002Q6VF78') {
      return { ok: false, value: false };
    }
    if (this.state.minterAddress !== this.caller) {
      return { ok: false, value: false };
    }
    this.state.oracleAddress = newOracle;
    return { ok: true, value: true };
  }

  setMintPaused(paused: boolean): Result<boolean> {
    if (this.state.minterAddress !== this.caller) {
      return { ok: false, value: false };
    }
    this.state.mintPaused = paused;
    return { ok: true, value: true };
  }

  setTokenUri(newUri: string): Result<boolean> {
    if (this.state.minterAddress !== this.caller) {
      return { ok: false, value: false };
    }
    this.state.tokenUri = newUri;
    return { ok: true, value: true };
  }

  transfer(amount: number, sender: string, recipient: string): Result<boolean> {
    if (amount <= 0) return { ok: false, value: false };
    if (recipient === 'SP000000000000000000002Q6VF78') return { ok: false, value: false };
    if (sender !== this.caller) return { ok: false, value: false };
    if ((this.state.balances[sender] || 0) < amount) return { ok: false, value: false };
    this.state.balances[sender] = (this.state.balances[sender] || 0) - amount;
    this.state.balances[recipient] = (this.state.balances[recipient] || 0) + amount;
    this.ftEvents.push({ type: 'transfer', amount, sender, recipient });
    return { ok: true, value: true };
  }

  approve(spender: string, amount: number): Result<boolean> {
    if (amount <= 0) return { ok: false, value: false };
    if (spender === 'SP000000000000000000002Q6VF78') return { ok: false, value: false };
    this.state.allowances[`${this.caller}:${spender}`] = amount;
    this.ftEvents.push({ type: 'approve', amount, sender: this.caller, recipient: spender });
    return { ok: true, value: true };
  }

  transferFrom(owner: string, recipient: string, amount: number): Result<boolean> {
    if (amount <= 0) return { ok: false, value: false };
    if (recipient === 'SP000000000000000000002Q6VF78') return { ok: false, value: false };
    if ((this.state.allowances[`${owner}:${this.caller}`] || 0) < amount) return { ok: false, value: false };
    if ((this.state.balances[owner] || 0) < amount) return { ok: false, value: false };
    this.state.balances[owner] = (this.state.balances[owner] || 0) - amount;
    this.state.balances[recipient] = (this.state.balances[recipient] || 0) + amount;
    this.state.allowances[`${owner}:${this.caller}`] = (this.state.allowances[`${owner}:${this.caller}`] || 0) - amount;
    this.ftEvents.push({ type: 'transfer-from', amount, sender: owner, recipient });
    return { ok: true, value: true };
  }

  mint(amount: number, recipient: string): Result<boolean> {
    if (amount <= 0) return { ok: false, value: false };
    if (recipient === 'SP000000000000000000002Q6VF78') return { ok: false, value: false };
    if (this.state.oracleAddress !== this.caller) return { ok: false, value: false };
    if (this.state.mintPaused) return { ok: false, value: false };
    if (this.state.totalSupply + amount > this.state.maxSupply) return { ok: false, value: false };
    this.state.balances[recipient] = (this.state.balances[recipient] || 0) + amount;
    this.state.totalSupply += amount;
    this.ftEvents.push({ type: 'mint', amount, recipient });
    return { ok: true, value: true };
  }

  burn(amount: number, owner: string): Result<boolean> {
    if (amount <= 0) return { ok: false, value: false };
    if (owner !== this.caller) return { ok: false, value: false };
    if ((this.state.balances[owner] || 0) < amount) return { ok: false, value: false };
    this.state.balances[owner] = (this.state.balances[owner] || 0) - amount;
    this.state.totalSupply -= amount;
    this.ftEvents.push({ type: 'burn', amount, recipient: owner });
    return { ok: true, value: true };
  }
}

describe('RecycleToken', () => {
  let contract: RecycleTokenMock;

  beforeEach(() => {
    contract = new RecycleTokenMock();
    contract.reset();
  });

  it('gets token name', () => {
    const result = contract.getName();
    expect(result.ok).toBe(true);
    expect(result.value).toBe('RecycleToken');
  });

  it('gets token symbol', () => {
    const result = contract.getSymbol();
    expect(result.ok).toBe(true);
    expect(result.value).toBe('RT');
  });

  it('gets token decimals', () => {
    const result = contract.getDecimals();
    expect(result.ok).toBe(true);
    expect(result.value).toBe(6);
  });

  it('gets total supply', () => {
    const result = contract.getTotalSupply();
    expect(result.ok).toBe(true);
    expect(result.value).toBe(0);
  });

  it('gets max supply', () => {
    const result = contract.getMaxSupply();
    expect(result.ok).toBe(true);
    expect(result.value).toBe(1000000000000);
  });

  it('gets balance', () => {
    const result = contract.getBalance('ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM');
    expect(result.ok).toBe(true);
    expect(result.value).toBe(0);
  });

  it('gets allowance', () => {
    const result = contract.getAllowance('ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM', 'ST2TEST');
    expect(result.ok).toBe(true);
    expect(result.value).toBe(0);
  });

  it('gets token uri', () => {
    const result = contract.getTokenUri();
    expect(result.ok).toBe(true);
    expect(result.value).toBe(null);
  });

  it('checks mint paused', () => {
    const result = contract.isMintPaused();
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
  });

  it('sets minter successfully', () => {
    contract.state.minterAddress = 'ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM';
    const result = contract.setMinter('ST2TEST');
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.minterAddress).toBe('ST2TEST');
  });

  it('rejects set minter by non-minter', () => {
    contract.state.minterAddress = 'ST2TEST';
    const result = contract.setMinter('ST3TEST');
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it('rejects set minter to invalid principal', () => {
    contract.state.minterAddress = 'ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM';
    const result = contract.setMinter('SP000000000000000000002Q6VF78');
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it('sets oracle successfully', () => {
    contract.state.minterAddress = 'ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM';
    const result = contract.setOracle('ST2TEST');
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.oracleAddress).toBe('ST2TEST');
  });

  it('rejects set oracle by non-minter', () => {
    contract.state.minterAddress = 'ST2TEST';
    const result = contract.setOracle('ST3TEST');
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it('sets mint paused successfully', () => {
    contract.state.minterAddress = 'ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM';
    const result = contract.setMintPaused(false);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.mintPaused).toBe(false);
  });

  it('rejects set mint paused by non-minter', () => {
    contract.state.minterAddress = 'ST2TEST';
    const result = contract.setMintPaused(false);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it('sets token uri successfully', () => {
    contract.state.minterAddress = 'ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM';
    const result = contract.setTokenUri('https://example.com');
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.tokenUri).toBe('https://example.com');
  });

  it('rejects set token uri by non-minter', () => {
    contract.state.minterAddress = 'ST2TEST';
    const result = contract.setTokenUri('https://example.com');
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it('transfers tokens successfully', () => {
    contract.state.balances['ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM'] = 1000;
    const result = contract.transfer(500, 'ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM', 'ST2TEST');
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.balances['ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM']).toBe(500);
    expect(contract.state.balances['ST2TEST']).toBe(500);
    expect(contract.ftEvents).toEqual([{ type: 'transfer', amount: 500, sender: 'ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM', recipient: 'ST2TEST' }]);
  });

  it('rejects transfer with insufficient balance', () => {
    contract.state.balances['ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM'] = 100;
    const result = contract.transfer(500, 'ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM', 'ST2TEST');
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it('rejects transfer by non-sender', () => {
    contract.state.balances['ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM'] = 1000;
    contract.caller = 'ST3TEST';
    const result = contract.transfer(500, 'ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM', 'ST2TEST');
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it('rejects transfer to invalid recipient', () => {
    contract.state.balances['ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM'] = 1000;
    const result = contract.transfer(500, 'ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM', 'SP000000000000000000002Q6VF78');
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it('approves spender successfully', () => {
    const result = contract.approve('ST2TEST', 500);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.allowances['ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM:ST2TEST']).toBe(500);
    expect(contract.ftEvents).toEqual([{ type: 'approve', amount: 500, sender: 'ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM', recipient: 'ST2TEST' }]);
  });

  it('rejects approve with zero amount', () => {
    const result = contract.approve('ST2TEST', 0);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it('transfers from approved amount successfully', () => {
    contract.state.balances['ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM'] = 1000;
    contract.state.allowances['ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM:ST2TEST'] = 500;
    contract.caller = 'ST2TEST';
    const result = contract.transferFrom('ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM', 'ST3TEST', 300);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.balances['ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM']).toBe(700);
    expect(contract.state.balances['ST3TEST']).toBe(300);
    expect(contract.state.allowances['ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM:ST2TEST']).toBe(200);
    expect(contract.ftEvents).toEqual([{ type: 'transfer-from', amount: 300, sender: 'ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM', recipient: 'ST3TEST' }]);
  });

  it('rejects transfer-from with insufficient allowance', () => {
    contract.state.balances['ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM'] = 1000;
    contract.state.allowances['ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM:ST2TEST'] = 200;
    contract.caller = 'ST2TEST';
    const result = contract.transferFrom('ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM', 'ST3TEST', 300);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it('mints tokens successfully', () => {
    contract.state.minterAddress = 'ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM';
    contract.state.oracleAddress = 'ST2TEST';
    contract.caller = 'ST2TEST';
    contract.state.mintPaused = false;
    const result = contract.mint(1000, 'ST3TEST');
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.balances['ST3TEST']).toBe(1000);
    expect(contract.state.totalSupply).toBe(1000);
    expect(contract.ftEvents).toEqual([{ type: 'mint', amount: 1000, recipient: 'ST3TEST' }]);
  });

  it('rejects mint by non-oracle', () => {
    contract.state.minterAddress = 'ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM';
    contract.state.oracleAddress = 'ST2TEST';
    contract.caller = 'ST3TEST';
    const result = contract.mint(1000, 'ST3TEST');
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it('rejects mint when paused', () => {
    contract.state.minterAddress = 'ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM';
    contract.state.oracleAddress = 'ST2TEST';
    contract.caller = 'ST2TEST';
    contract.state.mintPaused = true;
    const result = contract.mint(1000, 'ST3TEST');
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it('rejects mint exceeding max supply', () => {
    contract.state.minterAddress = 'ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM';
    contract.state.oracleAddress = 'ST2TEST';
    contract.caller = 'ST2TEST';
    contract.state.mintPaused = false;
    contract.state.totalSupply = 1000000000000;
    const result = contract.mint(1, 'ST3TEST');
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it('burns tokens successfully', () => {
    contract.state.balances['ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM'] = 1000;
    contract.state.totalSupply = 1000;
    const result = contract.burn(500, 'ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM');
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.balances['ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM']).toBe(500);
    expect(contract.state.totalSupply).toBe(500);
    expect(contract.ftEvents).toEqual([{ type: 'burn', amount: 500, recipient: 'ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM' }]);
  });

  it('rejects burn with insufficient balance', () => {
    contract.state.balances['ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM'] = 100;
    const result = contract.burn(500, 'ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM');
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it('rejects burn by non-owner', () => {
    contract.state.balances['ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM'] = 1000;
    contract.caller = 'ST2TEST';
    const result = contract.burn(500, 'ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM');
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it('parses Clarity types correctly', () => {
    const name = stringUtf8CV('RecycleToken');
    const amount = uintCV(1000);
    const principal = principalCV('ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM');
    expect(name.value).toBe('RecycleToken');
    expect(amount.value).toEqual(BigInt(1000));
    expect(principal.value).toBe('ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM');
  });
});