// RecyclingEvent.test.ts

import { describe, it, expect, beforeEach } from "vitest";
import { stringUtf8CV, stringAsciiCV, uintCV, principalCV, boolCV, ClarityType } from "@stacks/transactions";

const ERR_NOT_AUTHORIZED = 100;
const ERR_INVALID_MATERIAL = 101;
const ERR_INVALID_AMOUNT = 102;
const ERR_INVALID_LOCATION = 103;
const ERR_INVALID_PROOF_HASH = 104;
const ERR_EVENT_ALREADY_EXISTS = 106;
const ERR_EVENT_NOT_FOUND = 107;
const ERR_ALREADY_VERIFIED = 108;
const ERR_VERIFICATION_FAILED = 109;
const ERR_MINT_FAILED = 110;
const ERR_MAX_EVENTS_EXCEEDED = 111;
const ERR_INVALID_REWARD_AMOUNT = 113;
const ERR_ORACLE_NOT_SET = 114;
const ERR_INVALID_WEIGHT_UNIT = 116;
const ERR_INVALID_CATEGORY = 117;

interface RecyclingEvent {
  user: string;
  material: string;
  amount: number;
  unit: string;
  location: string;
  timestamp: number;
  proofHash: string;
  verified: boolean;
  category: string;
  rewardClaimed: boolean;
}

interface VerificationRecord {
  verifier: string;
  verificationTimestamp: number;
  feePaid: boolean;
}

interface Result<T> {
  ok: boolean;
  value: T;
}

class RecycleTokenMock {
  mint(amount: number, recipient: string): Result<number> {
    return { ok: true, value: amount };
  }
}

class RecyclingEventMock {
  state: {
    nextEventId: number;
    maxEvents: number;
    oraclePrincipal: string | null;
    defaultRewardRate: number;
    verificationFee: number;
    events: Map<number, RecyclingEvent>;
    eventsByUser: Map<string, number[]>;
    eventsByLocation: Map<string, number[]>;
    verificationRecords: Map<number, VerificationRecord>;
    proofHashes: Map<string, number>;
  } = {
    nextEventId: 0,
    maxEvents: 50000,
    oraclePrincipal: null,
    defaultRewardRate: 10,
    verificationFee: 50,
    events: new Map(),
    eventsByUser: new Map(),
    eventsByLocation: new Map(),
    verificationRecords: new Map(),
    proofHashes: new Map(),
  };
  blockHeight: number = 0;
  caller: string = "ST1TEST";
  admin: string = "ST1ADMIN";
  treasury: string = "ST1TREASURY";
  tokenMock: RecycleTokenMock;

  constructor() {
    this.tokenMock = new RecycleTokenMock();
    this.reset();
  }

  reset() {
    this.state = {
      nextEventId: 0,
      maxEvents: 50000,
      oraclePrincipal: null,
      defaultRewardRate: 10,
      verificationFee: 50,
      events: new Map(),
      eventsByUser: new Map(),
      eventsByLocation: new Map(),
      verificationRecords: new Map(),
      proofHashes: new Map(),
    };
    this.blockHeight = 0;
    this.caller = "ST1TEST";
  }

  setOracle(newOracle: string): Result<boolean> {
    if (this.caller !== this.admin) return { ok: false, value: false };
    this.state.oraclePrincipal = newOracle;
    return { ok: true, value: true };
  }

  setDefaultRewardRate(newRate: number): Result<boolean> {
    if (this.caller !== this.admin) return { ok: false, value: false };
    if (newRate > 100) return { ok: false, value: false };
    this.state.defaultRewardRate = newRate;
    return { ok: true, value: true };
  }

  setVerificationFee(newFee: number): Result<boolean> {
    if (this.caller !== this.admin) return { ok: false, value: false };
    if (newFee < 0) return { ok: false, value: false };
    this.state.verificationFee = newFee;
    return { ok: true, value: true };
  }

  submitEvent(
    material: string,
    amount: number,
    unit: string,
    location: string,
    proofHash: string,
    category: string
  ): Result<number> {
    if (this.state.nextEventId >= this.state.maxEvents) return { ok: false, value: ERR_MAX_EVENTS_EXCEEDED };
    if (!["plastic", "paper", "metal", "glass", "organic"].includes(material)) return { ok: false, value: ERR_INVALID_MATERIAL };
    if (amount <= 0 || amount > 10000) return { ok: false, value: ERR_INVALID_AMOUNT };
    if (!["kg", "lbs"].includes(unit)) return { ok: false, value: ERR_INVALID_WEIGHT_UNIT };
    if (location.length === 0 || location.length > 100) return { ok: false, value: ERR_INVALID_LOCATION };
    if (proofHash.length !== 64) return { ok: false, value: ERR_INVALID_PROOF_HASH };
    if (!["household", "industrial", "commercial"].includes(category)) return { ok: false, value: ERR_INVALID_CATEGORY };
    if (this.state.proofHashes.has(proofHash)) return { ok: false, value: ERR_EVENT_ALREADY_EXISTS };
    const id = this.state.nextEventId;
    const event: RecyclingEvent = {
      user: this.caller,
      material,
      amount,
      unit,
      location,
      timestamp: this.blockHeight,
      proofHash,
      verified: false,
      category,
      rewardClaimed: false,
    };
    this.state.events.set(id, event);
    if (!this.state.eventsByUser.has(this.caller)) {
      this.state.eventsByUser.set(this.caller, []);
    }
    this.state.eventsByUser.get(this.caller)!.push(id);
    if (!this.state.eventsByLocation.has(location)) {
      this.state.eventsByLocation.set(location, []);
    }
    this.state.eventsByLocation.get(location)!.push(id);
    this.state.proofHashes.set(proofHash, id);
    this.state.nextEventId++;
    return { ok: true, value: id };
  }

  getEvent(id: number): RecyclingEvent | null {
    return this.state.events.get(id) || null;
  }

  verifyEvent(eventId: number, verified: boolean): Result<boolean> {
    if (!this.state.oraclePrincipal) return { ok: false, value: ERR_ORACLE_NOT_SET };
    if (this.caller !== this.state.oraclePrincipal) return { ok: false, value: ERR_NOT_AUTHORIZED };
    const event = this.state.events.get(eventId);
    if (!event) return { ok: false, value: ERR_EVENT_NOT_FOUND };
    if (event.verified) return { ok: false, value: ERR_ALREADY_VERIFIED };
    if (verified) {
      this.state.verificationRecords.set(eventId, {
        verifier: this.caller,
        verificationTimestamp: this.blockHeight,
        feePaid: true,
      });
    }
    this.state.events.set(eventId, { ...event, verified });
    return { ok: true, value: verified };
  }

  rewardEvent(eventId: number, rewardAmount: number): Result<number> {
    const event = this.state.events.get(eventId);
    if (!event) return { ok: false, value: ERR_EVENT_NOT_FOUND };
    if (!event.verified) return { ok: false, value: ERR_VERIFICATION_FAILED };
    if (event.rewardClaimed) return { ok: false, value: 600 };
    if (rewardAmount <= 0) return { ok: false, value: ERR_INVALID_REWARD_AMOUNT };
    const mintResult = this.tokenMock.mint(rewardAmount, event.user);
    if (!mintResult.ok) return { ok: false, value: ERR_MINT_FAILED };
    this.state.events.set(eventId, { ...event, rewardClaimed: true });
    return { ok: true, value: mintResult.value };
  }

  batchVerifyEvents(eventIds: number[], verified: boolean): Result<boolean> {
    if (!this.state.oraclePrincipal) return { ok: false, value: ERR_ORACLE_NOT_SET };
    if (this.caller !== this.state.oraclePrincipal) return { ok: false, value: ERR_NOT_AUTHORIZED };
    for (const id of eventIds) {
      const result = this.verifyEvent(id, verified);
      if (!result.ok) return { ok: false, value: 700 };
    }
    return { ok: true, value: true };
  }

  getEventsByLocation(loc: string): number[] | null {
    return this.state.eventsByLocation.get(loc) || null;
  }

  getEventCount(): Result<number> {
    return { ok: true, value: this.state.nextEventId };
  }
}

describe("RecyclingEvent", () => {
  let contract: RecyclingEventMock;

  beforeEach(() => {
    contract = new RecyclingEventMock();
    contract.reset();
  });

  it("submits an event successfully", () => {
    contract.setOracle("ST1ORACLE");
    contract.caller = "ST1USER";
    const result = contract.submitEvent("plastic", 5, "kg", "RecycleCenterA", "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef", "household");
    expect(result.ok).toBe(true);
    expect(result.value).toBe(0);

    const event = contract.getEvent(0);
    expect(event?.material).toBe("plastic");
    expect(event?.amount).toBe(5);
    expect(event?.unit).toBe("kg");
    expect(event?.location).toBe("RecycleCenterA");
    expect(event?.proofHash).toBe("0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef");
    expect(event?.category).toBe("household");
    expect(event?.verified).toBe(false);
    expect(event?.rewardClaimed).toBe(false);
  });

  it("rejects duplicate event submission", () => {
    contract.setOracle("ST1ORACLE");
    contract.submitEvent("paper", 10, "lbs", "CenterB", "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef", "industrial");
    const result = contract.submitEvent("paper", 10, "lbs", "CenterB", "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef", "industrial");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_EVENT_ALREADY_EXISTS);
  });

  it("rejects invalid material", () => {
    contract.setOracle("ST1ORACLE");
    const result = contract.submitEvent("invalid", 5, "kg", "CenterA", "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef", "household");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_MATERIAL);
  });

  it("rejects invalid amount", () => {
    contract.setOracle("ST1ORACLE");
    const result = contract.submitEvent("plastic", 0, "kg", "CenterA", "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef", "household");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_AMOUNT);
  });

  it("rejects invalid unit", () => {
    contract.setOracle("ST1ORACLE");
    const result = contract.submitEvent("plastic", 5, "invalid", "CenterA", "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef", "household");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_WEIGHT_UNIT);
  });

  it("rejects invalid location", () => {
    contract.setOracle("ST1ORACLE");
    const result = contract.submitEvent("plastic", 5, "kg", "", "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef", "household");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_LOCATION);
  });

  it("rejects invalid proof hash length", () => {
    contract.setOracle("ST1ORACLE");
    const result = contract.submitEvent("plastic", 5, "kg", "CenterA", "short", "household");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_PROOF_HASH);
  });

  it("rejects invalid category", () => {
    contract.setOracle("ST1ORACLE");
    const result = contract.submitEvent("plastic", 5, "kg", "CenterA", "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef", "invalid");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_CATEGORY);
  });

  it("rejects verification without oracle", () => {
    contract.submitEvent("metal", 8, "lbs", "CenterD", "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef", "household");
    contract.caller = "ST1FAKE";
    const result = contract.verifyEvent(0, true);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_ORACLE_NOT_SET);
  });

  it("rejects reward for unverified event", () => {
    contract.setOracle("ST1ORACLE");
    contract.caller = "ST1USER";
    contract.submitEvent("plastic", 7, "lbs", "CenterG", "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef", "commercial");
    contract.caller = "ST1ADMIN";
    const result = contract.rewardEvent(0, 30);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_VERIFICATION_FAILED);
  });

  it("rejects batch verification without oracle", () => {
    contract.submitEvent("plastic", 6, "kg", "CenterL", "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef", "household");
    contract.caller = "ST1FAKE";
    const result = contract.batchVerifyEvents([0], true);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_ORACLE_NOT_SET);
  });

  it("returns events by location correctly", () => {
    contract.setOracle("ST1ORACLE");
    contract.caller = "ST1USER";
    contract.submitEvent("glass", 9, "lbs", "SharedCenter", "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef", "commercial");
    contract.submitEvent("metal", 11, "kg", "SharedCenter", "fedcba9876543210fedcba9876543210fedcba9876543210fedcba9876543210", "industrial");
    const result = contract.getEventsByLocation("SharedCenter");
    expect(result).toEqual([0, 1]);
  });

  it("sets oracle successfully", () => {
    contract.caller = "ST1ADMIN";
    const result = contract.setOracle("ST1ORACLE");
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.oraclePrincipal).toBe("ST1ORACLE");
  });

  it("rejects setting oracle without admin", () => {
    contract.caller = "ST1FAKE";
    const result = contract.setOracle("ST1ORACLE");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it("sets default reward rate successfully", () => {
    contract.caller = "ST1ADMIN";
    const result = contract.setDefaultRewardRate(20);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.defaultRewardRate).toBe(20);
  });

  it("rejects invalid default reward rate", () => {
    contract.caller = "ST1ADMIN";
    const result = contract.setDefaultRewardRate(150);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it("sets verification fee successfully", () => {
    contract.caller = "ST1ADMIN";
    const result = contract.setVerificationFee(100);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.verificationFee).toBe(100);
  });

  it("rejects negative verification fee", () => {
    contract.caller = "ST1ADMIN";
    const result = contract.setVerificationFee(-10);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it("returns correct event count", () => {
    contract.setOracle("ST1ORACLE");
    contract.caller = "ST1USER";
    contract.submitEvent("organic", 22, "kg", "CenterM", "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef", "household");
    contract.submitEvent("paper", 14, "lbs", "CenterN", "fedcba9876543210fedcba9876543210fedcba9876543210fedcba9876543210", "commercial");
    const result = contract.getEventCount();
    expect(result.ok).toBe(true);
    expect(result.value).toBe(2);
  });

  it("parses Clarity types correctly", () => {
    const material = stringUtf8CV("plastic");
    const amount = uintCV(5);
    const unit = stringUtf8CV("kg");
    const location = stringUtf8CV("CenterA");
    const proofHash = stringAsciiCV("0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef");
    const category = stringUtf8CV("household");
    const verified = boolCV(true);
    expect(material.value).toBe("plastic");
    expect(amount.value).toEqual(BigInt(5));
    expect(unit.value).toBe("kg");
    expect(location.value).toBe("CenterA");
    expect(proofHash.value).toBe("0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef");
    expect(category.value).toBe("household");
    expect(verified.type).toBe(ClarityType.BoolTrue);
  });

  it("rejects max events exceeded", () => {
    contract.setOracle("ST1ORACLE");
    contract.state.maxEvents = 1;
    contract.submitEvent("glass", 2, "lbs", "CenterP", "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef", "household");
    const result = contract.submitEvent("glass", 2, "lbs", "CenterP", "fedcba9876543210fedcba9876543210fedcba9876543210fedcba9876543210", "household");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_MAX_EVENTS_EXCEEDED);
  });
});