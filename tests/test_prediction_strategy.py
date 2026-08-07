import unittest

from prediction_strategy import evaluate_yes_trade, shrink_probability, yes_kelly_fraction


class PredictionStrategyTests(unittest.TestCase):
    def test_probability_is_blended_and_shrunk(self):
        result = shrink_probability(0.70, 0.50, model_weight=0.5, confidence=0.5)
        self.assertAlmostEqual(result, 0.55)

    def test_kelly_fraction(self):
        self.assertAlmostEqual(yes_kelly_fraction(0.60, 0.50), 0.20)

    def test_good_trade_is_sized_but_capped(self):
        decision = evaluate_yes_trade(
            bankroll=10_000,
            price=0.50,
            probability=0.60,
            fee_per_share=0.005,
            slippage_per_share=0.005,
            edge_buffer=0.02,
        )
        self.assertTrue(decision.should_trade)
        self.assertAlmostEqual(decision.risk_fraction, 0.02)
        self.assertEqual(decision.quantity, 392)

    def test_costs_can_reject_apparent_edge(self):
        decision = evaluate_yes_trade(
            bankroll=1_000,
            price=0.50,
            probability=0.53,
            fee_per_share=0.01,
            slippage_per_share=0.01,
            edge_buffer=0.02,
        )
        self.assertFalse(decision.should_trade)
        self.assertEqual(decision.quantity, 0)

    def test_invalid_input_is_rejected(self):
        with self.assertRaises(ValueError):
            evaluate_yes_trade(bankroll=100, price=1.1, probability=0.5)


if __name__ == "__main__":
    unittest.main()
