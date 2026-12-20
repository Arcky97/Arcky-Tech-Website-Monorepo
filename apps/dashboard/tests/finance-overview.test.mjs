import assert from "node:assert/strict";
import test from "node:test";
import {
  getFinanceDetails,
  getPeriodBalanceMessages,
  getPeriodTransactions,
  getTransactionTotals,
  groupTransactions,
  shiftFinanceDate
} from "../lib/financeOverview.ts";
import { formatTransactionDate } from "../lib/formatDate.ts";

const item = (transactionDate, name, type, amountMinor, currency = "EUR") => ({
  transactionDate, name, type, amountMinor, currency
});

test("groups every day of a leap-year month in order with per-currency totals", () => {
  const groups = groupTransactions([
    item("2024-02-29", "Pay", "income", 100),
    item("2024-02-01", "Food", "expense", 20),
    item("2024-02-01", "Ticket", "expense", 5),
    item("2024-02-01", "Other", "income", 8, "USD")
  ], "2024-02-15", "month", "");

  assert.equal(groups.length, 29);
  assert.equal(groups[0].date, "2024-02-01");
  assert.deepEqual(groups[0].totals, {
    EUR: { income: 0, expense: 25 },
    USD: { income: 8, expense: 0 }
  });
  assert.equal(groups[1].transactionCount, 0);
  assert.equal(groups[28].visibleItems[0].name, "Pay");
});

test("groups the full year by month and search does not change totals", () => {
  const groups = groupTransactions([
    item("2026-01-31", "Food", "expense", 30),
    item("2026-01-01", "Pay", "income", 100),
    item("2026-12-31", "Gift", "expense", 10),
    item("2027-01-01", "Outside", "income", 999)
  ], "2026-06-01", "year", "Food");

  assert.equal(groups.length, 12);
  assert.equal(groups[0].date, "2026-01");
  assert.deepEqual(groups[0].totals.EUR, { income: 100, expense: 30 });
  assert.deepEqual(groups[0].visibleItems.map(value => value.name), ["Food"]);
  assert.equal(groups[1].transactionCount, 0);
  assert.equal(groups[11].transactionCount, 1);
  assert.equal(groups[11].visibleItems.length, 0);
  assert.deepEqual(groupTransactions([
    item("2026-01-31", "Later", "expense", 5),
    item("2026-01-01", "Earlier", "income", null)
  ], "2026-06-01", "year", "")[0].visibleItems.map(value => value.name), ["Earlier", "Later"]);
});

test("period navigation clamps dates at month and leap-year boundaries", () => {
  assert.equal(shiftFinanceDate("2026-01-31", "month", 1), "2026-02-28");
  assert.equal(shiftFinanceDate("2024-02-29", "year", 1), "2025-02-28");
  assert.equal(shiftFinanceDate("2026-03-01", "day", -1), "2026-02-28");
});

test("date titles do not shift when the browser is west of UTC", () => {
  assert.equal(formatTransactionDate("2026-12-19", "day"), "19 december 2026");
});

test("period totals use all matching transactions and keep currencies separate", () => {
  const items = [
    item("2026-12-01", "Pay", "income", 100),
    item("2026-12-01", "Food", "expense", 20),
    item("2026-12-02", "Food", "expense", 5, "USD"),
    item("2026-12-02", "Unknown", "expense", null),
    item("2026-01-01", "Earlier", "income", 10),
    item("2027-01-01", "Next year", "income", 999)
  ];

  assert.deepEqual(getTransactionTotals(getPeriodTransactions(items, "2026-12-01", "day")), {
    EUR: { income: 100, expense: 20 }
  });
  assert.deepEqual(getTransactionTotals(getPeriodTransactions(items, "2026-12-01", "month")), {
    EUR: { income: 100, expense: 20 },
    USD: { income: 0, expense: 5 }
  });
  assert.equal(getTransactionTotals(getPeriodTransactions(items, "2026-12-01", "year")).EUR.income, 110);
  assert.deepEqual(getTransactionTotals([]), {});
});

test("balance messages distinguish savings, overspending and equal totals per currency", () => {
  const totals = getTransactionTotals([
    item("2026-12-01", "Pay", "income", 100),
    item("2026-12-02", "Food", "expense", 30),
    item("2026-12-02", "Travel", "expense", 20, "USD"),
    item("2026-12-03", "Pay", "income", 5, "USD"),
    item("2026-12-03", "Income", "income", 10, "GBP"),
    item("2026-12-03", "Expense", "expense", 10, "GBP")
  ]);
  assert.deepEqual(getPeriodBalanceMessages(totals, "month"), [
    { currency: "EUR", difference: 70, message: "You saved 70 EUR this month." },
    { currency: "USD", difference: -15, message: "You spent 15 USD more than your income for this period." },
    { currency: "GBP", difference: 0, message: "Your income and expenses are equal for this period (GBP)." }
  ]);
  assert.equal(getPeriodBalanceMessages(totals, "year")[0].message, "You saved 70 EUR this year.");
  assert.deepEqual(getPeriodBalanceMessages({}, "month"), []);
});

test("details aggregate names and highest days separately by type and currency", () => {
  const items = [
    item("2026-12-01", "Shop", "expense", 7),
    item("2026-12-02", "Shop", "expense", 5),
    item("2026-12-02", "Cafe", "expense", 8),
    item("2026-12-03", "Books", "expense", 8),
    item("2026-12-03", "Shop", "expense", null),
    item("2026-12-04", "Shop", "expense", 50, "USD"),
    item("2026-12-01", "Pay", "income", 100),
    item("2026-12-02", "Bonus", "income", 100)
  ];
  const [income, expense] = getFinanceDetails(items, "month");
  assert.deepEqual(income.currencies[0].highestPeriod, { amount: 100, labels: ["2026-12-01", "2026-12-02"] });
  assert.deepEqual(income.currencies[0].highestNames, { amount: 100, labels: ["Bonus", "Pay"] });
  assert.deepEqual(expense.currencies[0], {
    currency: "EUR",
    highestPeriod: { amount: 13, labels: ["2026-12-02"] },
    highestNames: { amount: 12, labels: ["Shop"] },
    lowestNames: { amount: 8, labels: ["Books", "Cafe"] }
  });
  assert.equal(expense.currencies[1].currency, "USD");
  assert.deepEqual(expense.frequencies[0], { name: "Shop", count: 4 });
});

test("yearly details rank months, include zero amounts, and handle empty types", () => {
  const [income, expense] = getFinanceDetails([
    item("2026-01-01", "Pay", "income", 10),
    item("2026-01-20", "Pay", "income", 20),
    item("2026-02-01", "Bonus", "income", 25),
    item("2026-02-02", "Free", "income", 0)
  ], "year");

  assert.deepEqual(income.currencies[0].highestPeriod, { amount: 30, labels: ["2026-01"] });
  assert.deepEqual(income.currencies[0].lowestNames, { amount: 0, labels: ["Free"] });
  assert.deepEqual(expense.currencies, []);
  assert.deepEqual(expense.frequencies, []);
});
