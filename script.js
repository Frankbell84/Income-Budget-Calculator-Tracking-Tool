/*
 * Budget Breakdown Tool
 *
 * This script handles all client‑side interactions: calculating
 * budget allocations, generating ideal mortgage payment ranges,
 * and managing dynamic lists of expenses and debts. It maintains
 * in‑memory arrays for expenses and debts and updates the DOM
 * whenever data changes.
 */

document.addEventListener('DOMContentLoaded', () => {
  // State
  const budgets = {
    needs: 0,
    wants: 0,
    savings: 0,
    totalIncome: 0,
  };
  let expenses = [];
  let debts = [];

  // Elements
  const incomeInput = document.getElementById('net-income');
  const needsPercentageInput = document.getElementById('needs-percentage');
  const wantsPercentageInput = document.getElementById('wants-percentage');
  const savingsPercentageInput = document.getElementById('savings-percentage');
  const calculateBudgetBtn = document.getElementById('calculate-budget');
  const percentWarning = document.getElementById('percent-warning');
  const needsPercentDisplay = document.getElementById('needs-percent-display');
  const wantsPercentDisplay = document.getElementById('wants-percent-display');
  const savingsPercentDisplay = document.getElementById('savings-percent-display');
  const needsAmountDisplay = document.getElementById('needs-amount');
  const wantsAmountDisplay = document.getElementById('wants-amount');
  const savingsAmountDisplay = document.getElementById('savings-amount');

  // Mortgage elements
  const mortgageMinRange = document.getElementById('mortgage-min');
  const mortgageMaxRange = document.getElementById('mortgage-max');
  const mortgageMinVal = document.getElementById('mortgage-min-val');
  const mortgageMaxVal = document.getElementById('mortgage-max-val');
  const calculateMortgageBtn = document.getElementById('calculate-mortgage');
  const mortgageIncomeDisplay = document.getElementById('mortgage-income');
  const mortgageMinPaymentDisplay = document.getElementById('mortgage-min-payment');
  const mortgageMaxPaymentDisplay = document.getElementById('mortgage-max-payment');

  // Expenses elements
  const expensesTableBody = document.querySelector('#expenses-table tbody');
  const addExpenseBtn = document.getElementById('add-expense');
  const totalExpenseDisplay = document.getElementById('total-expense');
  const needsExpenseDisplay = document.getElementById('needs-expense');
  const wantsExpenseDisplay = document.getElementById('wants-expense');
  const remainingNeedsDisplay = document.getElementById('remaining-needs');
  const remainingWantsDisplay = document.getElementById('remaining-wants');

  // Debt elements
  const debtsTableBody = document.querySelector('#debts-table tbody');
  const addDebtBtn = document.getElementById('add-debt');
  const totalDebtDisplay = document.getElementById('total-debt');
  const totalDebtPaymentsDisplay = document.getElementById('total-debt-payments');
  const debtToIncomeDisplay = document.getElementById('debt-to-income');

  /* Utility functions */
  function formatCurrency(value) {
    const number = parseFloat(value) || 0;
    return number.toLocaleString('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
    });
  }

  /**
   * Validate that the sum of percentages equals 100. If not,
   * display a warning but still allow calculation. Returns true if valid.
   */
  function validatePercentages(n, w, s) {
    const total = n + w + s;
    if (Math.round(total * 100) / 100 !== 100) {
      percentWarning.textContent =
        '⚠️ The percentages you entered add up to ' + total + '%. They should ideally total 100%. Results have been scaled accordingly.';
      percentWarning.style.display = 'block';
      return false;
    } else {
      percentWarning.textContent = '';
      percentWarning.style.display = 'none';
      return true;
    }
  }

  /**
   * Normalize percentages so they sum to 100%. Useful when user
   * enters values that do not add up to 100%.
   */
  function normalizePercentages(n, w, s) {
    const total = n + w + s;
    if (total === 0) {
      return { n: 0, w: 0, s: 0 };
    }
    return {
      n: (n / total) * 100,
      w: (w / total) * 100,
      s: (s / total) * 100,
    };
  }

  /**
   * Calculate budget allocations and update the UI.
   */
  function updateBudget() {
    const income = parseFloat(incomeInput.value) || 0;
    let needsPerc = parseFloat(needsPercentageInput.value) || 0;
    let wantsPerc = parseFloat(wantsPercentageInput.value) || 0;
    let savingsPerc = parseFloat(savingsPercentageInput.value) || 0;

    const isValid = validatePercentages(needsPerc, wantsPerc, savingsPerc);
    // If invalid, scale values so they sum to 100
    if (!isValid) {
      const normalized = normalizePercentages(needsPerc, wantsPerc, savingsPerc);
      needsPerc = normalized.n;
      wantsPerc = normalized.w;
      savingsPerc = normalized.s;
    }
    // Update budgets
    budgets.totalIncome = income;
    budgets.needs = (needsPerc / 100) * income;
    budgets.wants = (wantsPerc / 100) * income;
    budgets.savings = (savingsPerc / 100) * income;

    // Update displays
    needsPercentDisplay.textContent = needsPerc.toFixed(1) + '%';
    wantsPercentDisplay.textContent = wantsPerc.toFixed(1) + '%';
    savingsPercentDisplay.textContent = savingsPerc.toFixed(1) + '%';
    needsAmountDisplay.textContent = formatCurrency(budgets.needs);
    wantsAmountDisplay.textContent = formatCurrency(budgets.wants);
    savingsAmountDisplay.textContent = formatCurrency(budgets.savings);

    // Also update mortgage income display
    mortgageIncomeDisplay.textContent = formatCurrency(income);

    // Recompute summaries
    updateExpenseSummary();
    updateDebtSummary();
  }

  /**
   * Calculate mortgage range based on the income and slider
   * percentages.
   */
  function calculateMortgage() {
    const income = budgets.totalIncome || 0;
    const minPerc = parseInt(mortgageMinRange.value, 10) || 0;
    const maxPerc = parseInt(mortgageMaxRange.value, 10) || 0;
    const minPayment = (minPerc / 100) * income;
    const maxPayment = (maxPerc / 100) * income;
    mortgageMinPaymentDisplay.textContent = formatCurrency(minPayment);
    mortgageMaxPaymentDisplay.textContent = formatCurrency(maxPayment);
  }

  /**
   * Render the expenses table rows.
   */
  function renderExpenses() {
    // Clear existing rows
    expensesTableBody.innerHTML = '';
    expenses.forEach((exp) => {
      const tr = document.createElement('tr');
      // Description
      const descTd = document.createElement('td');
      const descInput = document.createElement('input');
      descInput.type = 'text';
      descInput.className = 'expense-desc';
      descInput.placeholder = 'Description';
      descInput.value = exp.description;
      descInput.addEventListener('input', (e) => {
        exp.description = e.target.value;
      });
      descTd.appendChild(descInput);
      tr.appendChild(descTd);

      // Category select
      const catTd = document.createElement('td');
      const catSelect = document.createElement('select');
      catSelect.className = 'expense-cat';
      ['Need', 'Want', 'Savings'].forEach((optionVal) => {
        const opt = document.createElement('option');
        opt.value = optionVal;
        opt.textContent = optionVal;
        if (exp.category === optionVal) opt.selected = true;
        catSelect.appendChild(opt);
      });
      catSelect.addEventListener('change', (e) => {
        exp.category = e.target.value;
        updateExpenseSummary();
      });
      catTd.appendChild(catSelect);
      tr.appendChild(catTd);

      // Amount input
      const amtTd = document.createElement('td');
      const amtInput = document.createElement('input');
      amtInput.type = 'number';
      amtInput.className = 'expense-amount';
      amtInput.min = '0';
      amtInput.step = '0.01';
      amtInput.value = exp.amount;
      amtInput.addEventListener('input', (e) => {
        exp.amount = parseFloat(e.target.value) || 0;
        updateExpenseSummary();
      });
      amtTd.appendChild(amtInput);
      tr.appendChild(amtTd);

      // Delete button
      const actionTd = document.createElement('td');
      const delBtn = document.createElement('button');
      delBtn.className = 'secondary-btn';
      delBtn.innerHTML = '<i class="fas fa-trash"></i>';
      delBtn.addEventListener('click', () => {
        expenses = expenses.filter((e) => e.id !== exp.id);
        renderExpenses();
        updateExpenseSummary();
      });
      actionTd.appendChild(delBtn);
      tr.appendChild(actionTd);

      expensesTableBody.appendChild(tr);
    });
  }

  /**
   * Render the debts table rows.
   */
  function renderDebts() {
    debtsTableBody.innerHTML = '';
    debts.forEach((debt) => {
      const tr = document.createElement('tr');
      // Name
      const nameTd = document.createElement('td');
      const nameInput = document.createElement('input');
      nameInput.type = 'text';
      nameInput.className = 'debt-name';
      nameInput.placeholder = 'Debt Name';
      nameInput.value = debt.name;
      nameInput.addEventListener('input', (e) => {
        debt.name = e.target.value;
      });
      nameTd.appendChild(nameInput);
      tr.appendChild(nameTd);
      // Balance
      const balTd = document.createElement('td');
      const balInput = document.createElement('input');
      balInput.type = 'number';
      balInput.className = 'debt-balance';
      balInput.min = '0';
      balInput.step = '0.01';
      balInput.value = debt.balance;
      balInput.addEventListener('input', (e) => {
        debt.balance = parseFloat(e.target.value) || 0;
        updateDebtSummary();
      });
      balTd.appendChild(balInput);
      tr.appendChild(balTd);
      // Payment
      const payTd = document.createElement('td');
      const payInput = document.createElement('input');
      payInput.type = 'number';
      payInput.className = 'debt-payment';
      payInput.min = '0';
      payInput.step = '0.01';
      payInput.value = debt.payment;
      payInput.addEventListener('input', (e) => {
        debt.payment = parseFloat(e.target.value) || 0;
        updateDebtSummary();
      });
      payTd.appendChild(payInput);
      tr.appendChild(payTd);
      // Delete button
      const actionTd = document.createElement('td');
      const delBtn = document.createElement('button');
      delBtn.className = 'secondary-btn';
      delBtn.innerHTML = '<i class="fas fa-trash"></i>';
      delBtn.addEventListener('click', () => {
        debts = debts.filter((d) => d.id !== debt.id);
        renderDebts();
        updateDebtSummary();
      });
      actionTd.appendChild(delBtn);
      tr.appendChild(actionTd);

      debtsTableBody.appendChild(tr);
    });
  }

  /**
   * Calculate expense totals and update summary displays.
   */
  function updateExpenseSummary() {
    let totalNeedsSpent = 0;
    let totalWantsSpent = 0;
    let totalSavingsSpent = 0;
    let totalSpent = 0;
    expenses.forEach((exp) => {
      const amt = parseFloat(exp.amount) || 0;
      totalSpent += amt;
      if (exp.category === 'Need') {
        totalNeedsSpent += amt;
      } else if (exp.category === 'Want') {
        totalWantsSpent += amt;
      } else {
        totalSavingsSpent += amt;
      }
    });
    // Update summary fields
    totalExpenseDisplay.textContent = formatCurrency(totalSpent);
    needsExpenseDisplay.textContent = formatCurrency(totalNeedsSpent);
    wantsExpenseDisplay.textContent = formatCurrency(totalWantsSpent);
    // Remaining budgets
    const remainingNeeds = budgets.needs - totalNeedsSpent;
    const remainingWants = budgets.wants - totalWantsSpent;
    remainingNeedsDisplay.textContent = formatCurrency(remainingNeeds);
    remainingWantsDisplay.textContent = formatCurrency(remainingWants);
  }

  /**
   * Calculate debt totals and DTI ratio then update summary displays.
   */
  function updateDebtSummary() {
    let totalBalance = 0;
    let totalPayments = 0;
    debts.forEach((debt) => {
      totalBalance += parseFloat(debt.balance) || 0;
      totalPayments += parseFloat(debt.payment) || 0;
    });
    totalDebtDisplay.textContent = formatCurrency(totalBalance);
    totalDebtPaymentsDisplay.textContent = formatCurrency(totalPayments);
    // Debt-to-income ratio
    let dti = 0;
    if (budgets.totalIncome > 0) {
      dti = (totalPayments / budgets.totalIncome) * 100;
    }
    debtToIncomeDisplay.textContent = dti.toFixed(1) + '%';
  }

  /**
   * Add a new expense row with default values.
   */
  function addExpense() {
    expenses.push({
      id: Date.now() + Math.random(),
      description: '',
      category: 'Need',
      amount: 0,
    });
    renderExpenses();
    updateExpenseSummary();
  }

  /**
   * Add a new debt row with default values.
   */
  function addDebt() {
    debts.push({
      id: Date.now() + Math.random(),
      name: '',
      balance: 0,
      payment: 0,
    });
    renderDebts();
    updateDebtSummary();
  }

  // Event listeners
  calculateBudgetBtn.addEventListener('click', () => {
    updateBudget();
  });
  // Range sliders update labels
  mortgageMinRange.addEventListener('input', (e) => {
    mortgageMinVal.textContent = e.target.value;
  });
  mortgageMaxRange.addEventListener('input', (e) => {
    mortgageMaxVal.textContent = e.target.value;
  });
  calculateMortgageBtn.addEventListener('click', () => {
    calculateMortgage();
  });
  addExpenseBtn.addEventListener('click', () => {
    addExpense();
  });
  addDebtBtn.addEventListener('click', () => {
    addDebt();
  });

  // Initialize default state
  updateBudget();
  renderExpenses();
  renderDebts();
  calculateMortgage();
});