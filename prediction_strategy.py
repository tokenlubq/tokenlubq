"""Risk-first helpers for trading binary prediction-market contracts.

A YES share is assumed to cost ``price`` and settle to 1 if the event occurs,
otherwise 0. Fees and slippage are supplied as cash costs per share.
"""

from __future__ import annotations

from dataclasses import dataclass
from math import isfinite


def _probability(value: float, name: str) -> float:
    if not isfinite(value) or not 0 <= value <= 1:
        raise ValueError(f"{name} must be between 0 and 1")
    return value


@dataclass(frozen=True)
class TradeDecision:
    """Calculated entry decision for a YES contract."""

    adjusted_probability: float
    edge_per_share: float
    minimum_required_edge: float
    kelly_fraction: float
    risk_fraction: float
    quantity: int
    should_trade: bool


def shrink_probability(
    model_probability: float,
    market_probability: float,
    model_weight: float,
    confidence: float = 1.0,
) -> float:
    """Blend a model with the market, then shrink uncertainty toward 50%.

    ``model_weight`` should be learned out of sample rather than chosen from a
    profitable-looking backtest. ``confidence`` can reflect data quality or
    ambiguity in the resolution criteria.
    """

    model_probability = _probability(model_probability, "model_probability")
    market_probability = _probability(market_probability, "market_probability")
    model_weight = _probability(model_weight, "model_weight")
    confidence = _probability(confidence, "confidence")
    blended = model_weight * model_probability + (1 - model_weight) * market_probability
    return 0.5 + confidence * (blended - 0.5)


def yes_kelly_fraction(probability: float, price: float) -> float:
    """Return full-Kelly bankroll fraction for a YES share, floored at zero."""

    probability = _probability(probability, "probability")
    price = _probability(price, "price")
    if price in (0, 1):
        return 0.0
    return max(0.0, (probability - price) / (1 - price))


def evaluate_yes_trade(
    *,
    bankroll: float,
    price: float,
    probability: float,
    fee_per_share: float = 0.0,
    slippage_per_share: float = 0.0,
    edge_buffer: float = 0.02,
    kelly_multiplier: float = 0.25,
    max_market_risk: float = 0.02,
) -> TradeDecision:
    """Evaluate a cost-aware entry and size it under an explicit loss cap.

    The quantity is the lower of fractional-Kelly sizing and the per-market
    bankroll cap. It is zero unless expected edge exceeds all estimated costs
    plus ``edge_buffer``.
    """

    if not isfinite(bankroll) or bankroll <= 0:
        raise ValueError("bankroll must be positive")
    price = _probability(price, "price")
    probability = _probability(probability, "probability")
    if price in (0, 1):
        raise ValueError("price must be strictly between 0 and 1")
    for value, name in (
        (fee_per_share, "fee_per_share"),
        (slippage_per_share, "slippage_per_share"),
        (edge_buffer, "edge_buffer"),
    ):
        if not isfinite(value) or value < 0:
            raise ValueError(f"{name} must be non-negative")
    kelly_multiplier = _probability(kelly_multiplier, "kelly_multiplier")
    max_market_risk = _probability(max_market_risk, "max_market_risk")

    costs = fee_per_share + slippage_per_share
    edge = probability - price - costs
    full_kelly = yes_kelly_fraction(probability, price + costs) if price + costs < 1 else 0.0
    risk_fraction = min(kelly_multiplier * full_kelly, max_market_risk)
    should_trade = edge >= edge_buffer and risk_fraction > 0
    quantity = int(bankroll * risk_fraction / (price + costs)) if should_trade else 0

    return TradeDecision(
        adjusted_probability=probability,
        edge_per_share=edge,
        minimum_required_edge=edge_buffer,
        kelly_fraction=full_kelly,
        risk_fraction=risk_fraction if should_trade else 0.0,
        quantity=quantity,
        should_trade=should_trade,
    )
