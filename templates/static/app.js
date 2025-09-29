document.addEventListener('DOMContentLoaded', () => {
    // Endereço da sua API
    const API_URL = 'http://localhost:8000/api/transactions/';

    // Elementos do DOM
    const totalIncomeEl = document.getElementById('total-income');
    const totalExpenseEl = document.getElementById('total-expense');
    const balanceEl = document.getElementById('balance');
    const transactionListEl = document.getElementById('transaction-list');
    const expenseForm = document.getElementById('expense-form');
    const openModalBtn = document.getElementById('open-modal-btn');
    const closeModalBtn = document.getElementById('close-modal-btn');
    const addExpenseModal = document.getElementById('add-expense-modal');
    const deleteConfirmModal = document.getElementById('delete-confirm-modal');
    const confirmDeleteBtn = document.getElementById('confirm-delete-btn');
    const cancelDeleteBtn = document.getElementById('cancel-delete-btn');
    const descriptionInput = document.getElementById('description');
    const amountInput = document.getElementById('amount');
    const categoryInput = document.getElementById('category');
    const dateInput = document.getElementById('date');
    const monthFilter = document.getElementById('month-filter');
    const categoryFilter = document.getElementById('category-filter');
    const chartCanvas = document.getElementById('expense-chart');

    // Estado da aplicação
    let transactions = [];
    let chartInstance = null;
    let transactionToDeleteId = null;

    const fixedIncome = 5000;
    const categories = ['Moradia', 'Alimentação', 'Transporte', 'Lazer', 'Saúde', 'Educação', 'Outros'];
    const categoryColors = {
        'Moradia': '#FF6384',
        'Alimentação': '#36A2EB',
        'Transporte': '#FFCE56',
        'Lazer': '#4BC0C0',
        'Saúde': '#9966FF',
        'Educação': '#FF9F40',
        'Outros': '#C9CBCF'
    };

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(amount);
    };

    const formatDate = (dateString) => {
        const [year, month, day] = dateString.split('-');
        return `${day}/${month}/${year}`;
    };

    // Funções de Modal
    const openModal = (modal) => {
        modal.classList.remove('hidden');
        setTimeout(() => {
            modal.classList.remove('opacity-0');
            modal.querySelector('div').classList.remove('scale-95');
        }, 10);
    };

    const closeModal = (modal) => {
        modal.classList.add('opacity-0');
        modal.querySelector('div').classList.add('scale-95');
        setTimeout(() => modal.classList.add('hidden'), 300);
    };

    const populateCategories = () => {
        categories.forEach(cat => {
            const option = document.createElement('option');
            option.value = cat;
            option.textContent = cat;
            categoryInput.appendChild(option.cloneNode(true));
            categoryFilter.appendChild(option);
        });
    };
    
    const populateMonths = () => {
        const months = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
        const currentMonth = new Date().getMonth();
        monthFilter.innerHTML = '<option value="all">Todos os Meses</option>';
        months.forEach((month, index) => {
            const option = document.createElement('option');
            option.value = index;
            option.textContent = month;
            if (index === currentMonth) {
                option.selected = true;
            }
            monthFilter.appendChild(option);
        });
    };

    const fetchTransactions = async () => {
        try {
            const response = await fetch(API_URL);
            if (!response.ok) {
                throw new Error('Erro ao buscar transações da API');
            }
            transactions = await response.json();
            applyFilters();
        } catch (error) {
            console.error('Erro:', error);
            alert('Erro ao carregar dados. Tente novamente.');
        }
    };

    const renderTransactions = (txs) => {
        transactionListEl.innerHTML = '';
        if (txs.length === 0) {
            transactionListEl.innerHTML = `<p class="text-center text-gray-500 py-4">Nenhuma transação encontrada.</p>`;
            return;
        }

        txs.forEach(t => {
            const transactionDiv = document.createElement('div');
            transactionDiv.className = 'flex items-center justify-between p-3 border-b border-gray-200 last:border-b-0 hover:bg-gray-50 rounded-lg';
            transactionDiv.innerHTML = `
                <div class="flex items-center space-x-4">
                    <div class="w-10 h-10 flex items-center justify-center rounded-full" style="background-color: ${categoryColors[t.category] + '20'};">
                        <i class="fas ${getCategoryIcon(t.category)}" style="color: ${categoryColors[t.category]};"></i>
                    </div>
                    <div>
                        <p class="font-semibold">${t.description}</p>
                        <p class="text-sm text-gray-500">${formatDate(t.date)}</p>
                    </div>
                </div>
                <div class="text-right">
                    <p class="font-semibold text-red-500">${formatCurrency(t.amount)}</p>
                    <button data-id="${t.id}" class="delete-btn text-gray-400 hover:text-red-600 transition-colors text-sm">
                        <i class="fas fa-trash-alt"></i> Excluir
                    </button>
                </div>
            `;
            transactionListEl.appendChild(transactionDiv);
        });

        document.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                transactionToDeleteId = e.currentTarget.dataset.id;
                openModal(deleteConfirmModal);
            });
        });
    };
    
    const getCategoryIcon = (category) => {
        const icons = {
            'Moradia': 'fa-home',
            'Alimentação': 'fa-utensils',
            'Transporte': 'fa-car',
            'Lazer': 'fa-film',
            'Saúde': 'fa-heartbeat',
            'Educação': 'fa-graduation-cap',
            'Outros': 'fa-ellipsis-h'
        };
        return icons[category] || 'fa-question-circle';
    }

    const updateDashboard = (txs) => {
        const totalExpense = txs.reduce((acc, t) => acc + t.amount, 0);
        const balance = fixedIncome - totalExpense;

        totalIncomeEl.textContent = formatCurrency(fixedIncome);
        totalExpenseEl.textContent = formatCurrency(totalExpense);
        balanceEl.textContent = formatCurrency(balance);
    };

    const updateChart = (txs) => {
        if (chartInstance) {
            chartInstance.destroy();
        }

        const dataByCategory = txs.reduce((acc, t) => {
            acc[t.category] = (acc[t.category] || 0) + t.amount;
            return acc;
        }, {});

        const labels = Object.keys(dataByCategory);
        const data = Object.values(dataByCategory);
        const backgroundColors = labels.map(label => categoryColors[label] || '#CCCCCC');

        if (labels.length === 0) {
            chartCanvas.style.display = 'none';
            return;
        }
        chartCanvas.style.display = 'block';

        const ctx = chartCanvas.getContext('2d');
        chartInstance = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Despesas',
                    data: data,
                    backgroundColor: backgroundColors,
                    borderColor: '#ffffff',
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'right',
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                let label = context.label || '';
                                if (label) {
                                    label += ': ';
                                }
                                if (context.parsed !== null) {
                                    label += formatCurrency(context.parsed);
                                }
                                return label;
                            }
                        }
                    }
                }
            }
        });
    };
    
    const applyFilters = () => {
        const selectedMonth = monthFilter.value;
        const selectedCategory = categoryFilter.value;
        
        let filteredTransactions = transactions;

        if (selectedMonth !== 'all') {
            filteredTransactions = filteredTransactions.filter(t => {
                const transactionDate = new Date(t.date);
                return transactionDate.getFullYear() === new Date().getFullYear() && transactionDate.getMonth() == selectedMonth;
            });
        }
        
        if (selectedCategory !== 'all') {
            filteredTransactions = filteredTransactions.filter(t => t.category === selectedCategory);
        }

        let listTransactions = [...filteredTransactions];
        listTransactions.sort((a, b) => new Date(b.date) - new Date(a.date));

        renderTransactions(listTransactions);
        updateDashboard(filteredTransactions);
        updateChart(filteredTransactions);
    };

    // Event Handlers
    expenseForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const newTransaction = {
            description: descriptionInput.value,
            amount: parseFloat(amountInput.value),
            category: categoryInput.value,
            date: dateInput.value,
        };

        try {
            const response = await fetch(API_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(newTransaction),
            });
            if (!response.ok) {
                throw new Error('Erro ao adicionar transação na API');
            }
            expenseForm.reset();
            dateInput.valueAsDate = new Date();
            closeModal(addExpenseModal);
            fetchTransactions(); // Atualiza a lista após a adição
        } catch (error) {
            console.error('Erro:', error);
            alert('Erro ao salvar despesa. Tente novamente.');
        }
    });

    openModalBtn.addEventListener('click', () => {
        dateInput.valueAsDate = new Date();
        openModal(addExpenseModal);
    });
    closeModalBtn.addEventListener('click', () => closeModal(addExpenseModal));
    
    confirmDeleteBtn.addEventListener('click', async () => {
        try {
            const response = await fetch(`${API_URL}${transactionToDeleteId}/`, {
                method: 'DELETE',
            });
            if (!response.ok) {
                throw new Error('Erro ao excluir transação na API');
            }
            closeModal(deleteConfirmModal);
            fetchTransactions(); // Atualiza a lista após a exclusão
        } catch (error) {
            console.error('Erro:', error);
            alert('Erro ao excluir despesa. Tente novamente.');
        }
    });

    cancelDeleteBtn.addEventListener('click', () => closeModal(deleteConfirmModal));
    
    monthFilter.addEventListener('change', applyFilters);
    categoryFilter.addEventListener('change', applyFilters);

    // Inicialização
    populateCategories();
    populateMonths();
    fetchTransactions();
});