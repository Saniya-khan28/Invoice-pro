
// ==========================================
// INVOICEPRO - SMART INVOICE GENERATOR
// ==========================================


// 1. SELECT ELEMENTS
const invoiceForm = document.getElementById("invoiceForm");
const invoiceItems = document.getElementById("invoiceItems");
const addItemBtn = document.getElementById("addItemBtn");

const discountInput = document.getElementById("discount");
const taxInput = document.getElementById("tax");

const subtotalElement = document.getElementById("subtotal");
const discountAmountElement = document.getElementById("discountAmount");
const taxAmountElement = document.getElementById("taxAmount");
const totalAmountElement = document.getElementById("totalAmount");

const recentInvoicesBody = document.getElementById("recentInvoicesBody");


// 2. LOCAL STORAGE
let invoices = JSON.parse(localStorage.getItem("invoiceProData")) || [];

function saveToStorage() {
    localStorage.setItem("invoiceProData", JSON.stringify(invoices));
}


// 3. FORMAT CURRENCY
function formatCurrency(amount) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2
    }).format(amount);
}


// 4. SAFE HTML TEXT
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}


// 5. ADD INVOICE ITEM
function addInvoiceItem(name = "", qty = 1, price = 0) {
    const row = document.createElement("div");
    row.className = "item-row";

    row.innerHTML = `
        <input
            type="text"
            class="item-name"
            placeholder="Item name"
            value="${escapeHTML(name)}"
        >

        <input
            type="number"
            class="item-qty"
            min="1"
            value="${qty}"
        >

        <input
            type="number"
            class="item-price"
            min="0"
            step="0.01"
            value="${price}"
        >

        <span class="item-total">₹0.00</span>

        <button type="button" class="remove-item" aria-label="Remove item">
            ×
        </button>
    `;

    invoiceItems.appendChild(row);
    calculateInvoice();
}


// 6. CALCULATE INVOICE TOTALS
function calculateInvoice() {
    let subtotal = 0;

    const rows = invoiceItems.querySelectorAll(".item-row");

    rows.forEach(row => {
        const qty = Math.max(
            0,
            Number(row.querySelector(".item-qty").value) || 0
        );

        const price = Math.max(
            0,
            Number(row.querySelector(".item-price").value) || 0
        );

        const itemTotal = qty * price;

        row.querySelector(".item-total").textContent =
            formatCurrency(itemTotal);

        subtotal += itemTotal;
    });

    const discountPercent = Math.min(
        100,
        Math.max(0, Number(discountInput.value) || 0)
    );

    const taxPercent = Math.max(
        0,
        Number(taxInput.value) || 0
    );

    const discountAmount = subtotal * discountPercent / 100;
    const taxableAmount = subtotal - discountAmount;
    const taxAmount = taxableAmount * taxPercent / 100;
    const total = taxableAmount + taxAmount;

    subtotalElement.textContent = formatCurrency(subtotal);
    discountAmountElement.textContent = formatCurrency(discountAmount);
    taxAmountElement.textContent = formatCurrency(taxAmount);
    totalAmountElement.textContent = formatCurrency(total);

    return {
        subtotal,
        discountPercent,
        discountAmount,
        taxPercent,
        taxAmount,
        total
    };
}


// 7. ITEM BUTTON EVENTS
addItemBtn.addEventListener("click", () => {
    addInvoiceItem();
});

invoiceItems.addEventListener("input", calculateInvoice);

invoiceItems.addEventListener("click", event => {
    if (event.target.classList.contains("remove-item")) {
        const rows = invoiceItems.querySelectorAll(".item-row");

        if (rows.length > 1) {
            event.target.closest(".item-row").remove();
            calculateInvoice();
        }
    }
});

discountInput.addEventListener("input", calculateInvoice);
taxInput.addEventListener("input", calculateInvoice);


// 8. SET DEFAULT DATES
const invoiceDateInput = document.getElementById("invoiceDate");
const dueDateInput = document.getElementById("dueDate");

const today = new Date();

function formatDateForInput(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

if (invoiceDateInput && !invoiceDateInput.value) {
    invoiceDateInput.value = formatDateForInput(today);
}

if (dueDateInput && !dueDateInput.value) {
    const dueDate = new Date(today);
    dueDate.setDate(dueDate.getDate() + 7);
    dueDateInput.value = formatDateForInput(dueDate);
}


// 9. GENERATE INVOICE NUMBER
function generateInvoiceNumber() {
    const nextNumber = invoices.length + 1;
    return `INV-${String(nextNumber).padStart(3, "0")}`;
}


// 10. GET CURRENT FORM DATA
function getInvoiceData() {
    const calculation = calculateInvoice();

    const items = [...invoiceItems.querySelectorAll(".item-row")].map(row => ({
        name: row.querySelector(".item-name").value.trim(),
        qty: Number(row.querySelector(".item-qty").value),
        price: Number(row.querySelector(".item-price").value),
        total:
            Number(row.querySelector(".item-qty").value) *
            Number(row.querySelector(".item-price").value)
    }));

    return {
        businessName: document.getElementById("businessName").value.trim(),
        customerName: document.getElementById("customerName").value.trim(),
        invoiceDate: invoiceDateInput.value,
        dueDate: dueDateInput.value,
        items,
        ...calculation,
        status: "Pending"
    };
}


// 11. SAVE INVOICE
invoiceForm.addEventListener("submit", event => {
    event.preventDefault();

    const data = getInvoiceData();

    if (!data.businessName || !data.customerName) {
        alert("Please enter business name and customer name.");
        return;
    }

    if (!data.items.length || data.items.some(item =>
        !item.name || item.qty <= 0 || item.price < 0
    )) {
        alert("Please enter valid details for every invoice item.");
        return;
    }

    const invoice = {
        id: Date.now(),
        invoiceNo: generateInvoiceNumber(),
        ...data
    };

    invoices.unshift(invoice);

    saveToStorage();
    renderInvoices();
    updateDashboardStats();

    alert("Invoice saved successfully!");

    invoiceForm.reset();
    invoiceItems.innerHTML = "";

    addInvoiceItem();

    invoiceDateInput.value = formatDateForInput(new Date());

    const newDueDate = new Date();
    newDueDate.setDate(newDueDate.getDate() + 7);
    dueDateInput.value = formatDateForInput(newDueDate);

    discountInput.value = 0;
    taxInput.value = 0;

    calculateInvoice();
});


// 12. DISPLAY RECENT INVOICES
function renderInvoices() {
    if (!recentInvoicesBody) return;

    recentInvoicesBody.innerHTML = "";

    invoices.slice(0, 4).forEach(invoice => {
        const row = document.createElement("tr");

        row.innerHTML = `
            <td>${escapeHTML(invoice.invoiceNo)}</td>
            <td>${escapeHTML(invoice.customerName)}</td>
            <td>${formatCurrency(invoice.total)}</td>
            <td>
                <span class="status ${invoice.status.toLowerCase()}">
                    ${escapeHTML(invoice.status)}
                </span>
            </td>
            <td>${escapeHTML(invoice.invoiceDate)}</td>
            <td>
                <button type="button" data-delete="${invoice.id}">
                    Delete
                </button>
            </td>
        `;

        recentInvoicesBody.appendChild(row);
    });

    renderAllInvoices();
}


// 13. DISPLAY ALL INVOICES
function renderAllInvoices() {
    const allInvoicesBody = document.getElementById("allInvoicesBody");

    if (!allInvoicesBody) return;

    allInvoicesBody.innerHTML = "";

    invoices.forEach(invoice => {
        const row = document.createElement("tr");

        row.innerHTML = `
            <td>${escapeHTML(invoice.invoiceNo)}</td>
            <td>${escapeHTML(invoice.customerName)}</td>
            <td>${formatCurrency(invoice.total)}</td>
            <td>${escapeHTML(invoice.status)}</td>
            <td>${escapeHTML(invoice.invoiceDate)}</td>
            <td>
                <button type="button" data-delete="${invoice.id}">
                    Delete
                </button>
            </td>
        `;

        allInvoicesBody.appendChild(row);
    });
}


// 14. DELETE INVOICE
document.addEventListener("click", event => {
    const deleteButton = event.target.closest("[data-delete]");

    if (!deleteButton) return;

    const invoiceId = Number(deleteButton.dataset.delete);

    if (confirm("Are you sure you want to delete this invoice?")) {
        invoices = invoices.filter(invoice => invoice.id !== invoiceId);

        saveToStorage();
        renderInvoices();
        updateDashboardStats();
    }
});


// 15. DASHBOARD STATISTICS
function updateDashboardStats() {
    const totalInvoices = invoices.length;

    const totalInvoiced = invoices.reduce(
        (sum, invoice) => sum + invoice.total,
        0
    );

    const paidInvoices = invoices.filter(
        invoice => invoice.status === "Paid"
    ).length;

    const pendingInvoices = invoices.filter(
        invoice => invoice.status === "Pending"
    ).length;

    document.getElementById("totalInvoices").textContent = totalInvoices;

    document.getElementById("totalInvoiced").textContent =
        formatCurrency(totalInvoiced);

    document.getElementById("paidInvoices").textContent = paidInvoices;

    document.getElementById("pendingInvoices").textContent =
        pendingInvoices;
}


// 16. SIDEBAR NAVIGATION


const invoiceCard = document.getElementById("invoiceFormCard");
const dashboardInvoiceArea = document.getElementById("dashboardInvoiceArea");
const createInvoicePageContent = document.getElementById("createInvoicePageContent");

function showPage(pageId) {

    if (pageId === "create-invoice" && invoiceCard && createInvoicePageContent) {
        createInvoicePageContent.appendChild(invoiceCard);
    }

    if (pageId === "dashboard" && invoiceCard && dashboardInvoiceArea) {
        dashboardInvoiceArea.appendChild(invoiceCard);
    }

    document.querySelectorAll(".page-section").forEach(section => {
        section.classList.remove("active");
    });

    const selectedPage = document.getElementById(pageId);

    if (selectedPage) {
        selectedPage.classList.add("active");
    }

    document.querySelectorAll(".nav-link").forEach(link => {
        link.classList.toggle("active", link.dataset.page === pageId);
    });
}


// 17. SEARCH INVOICES

document.querySelectorAll(".nav-link").forEach(link => {
    link.addEventListener("click", event => {
        event.preventDefault();
        showPage(link.dataset.page);
    });
});

document.querySelectorAll("[data-navigate]").forEach(button => {
    button.addEventListener("click", () => {
        showPage(button.dataset.navigate);
    });
});

const globalSearch = document.getElementById("globalSearch");

if (globalSearch) {
    globalSearch.addEventListener("input", () => {
        const searchText = globalSearch.value.toLowerCase();

        document.querySelectorAll("#recentInvoicesBody tr").forEach(row => {
            row.style.display = row.textContent.toLowerCase().includes(searchText)
                ? ""
                : "none";
        });
    });
}


// 18. REVENUE CHART
function createRevenueChart() {
    const chartCanvas = document.getElementById("revenueChart");

    if (!chartCanvas || typeof Chart === "undefined") return;

    const monthlyRevenue = Array(6).fill(0);

    invoices.forEach(invoice => {
        const date = new Date(invoice.invoiceDate);

        if (Number.isNaN(date.getTime())) return;

        const monthDifference =
            (today.getFullYear() - date.getFullYear()) * 12 +
            today.getMonth() - date.getMonth();

        if (monthDifference >= 0 && monthDifference < 6) {
            monthlyRevenue[5 - monthDifference] += invoice.total;
        }
    });

    const months = [];

    for (let i = 5; i >= 0; i--) {
        const date = new Date(today.getFullYear(), today.getMonth() - i, 1);

        months.push(date.toLocaleString("en-IN", {
            month: "short"
        }));
    }

    if (window.invoiceChart) {
        window.invoiceChart.destroy();
    }

    window.invoiceChart = new Chart(chartCanvas, {
        type: "line",

        data: {
            labels: months,

            datasets: [{
                label: "Revenue",
                data: monthlyRevenue,
                borderWidth: 3,
                tension: 0.4,
                fill: true
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            plugins: {
                legend: {
                    display: false
                }
            },

            scales: {
                y: {
                    beginAtZero: true
                }
            }
        }
    });
}


// 19. DOWNLOAD / PRINT INVOICE AS PDF
function downloadInvoicePDF() {
    const data = getInvoiceData();

    if (!data.businessName || !data.customerName) {
        alert("Please enter business and customer details first.");
        return;
    }

    if (!data.items.length || data.items.some(item =>
        !item.name || item.qty <= 0 || item.price < 0
    )) {
        alert("Please enter valid invoice item details first.");
        return;
    }

    const printWindow = window.open("", "_blank");

    if (!printWindow) {
        alert("Please allow pop-ups to download your invoice.");
        return;
    }

    const itemRows = data.items.map(item => `
        <tr>
            <td>${escapeHTML(item.name)}</td>
            <td>${item.qty}</td>
            <td>${formatCurrency(item.price)}</td>
            <td>${formatCurrency(item.total)}</td>
        </tr>
    `).join("");

    printWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>InvoicePro Invoice</title>
            <style>
                body {
                    font-family: Arial, sans-serif;
                    padding: 40px;
                    color: #333;
                }

                h1 { color: #a47d45; }

                .details {
                    display: flex;
                    justify-content: space-between;
                    margin: 35px 0;
                }

                table {
                    width: 100%;
                    border-collapse: collapse;
                }

                th, td {
                    padding: 13px;
                    border-bottom: 1px solid #ddd;
                    text-align: left;
                }

                th { background: #f5efe5; }

                .totals {
                    width: 280px;
                    margin: 30px 0 0 auto;
                }

                .totals p {
                    display: flex;
                    justify-content: space-between;
                }

                .grand-total {
                    font-size: 20px;
                    font-weight: bold;
                    color: #a47d45;
                }
            </style>
        </head>

        <body>
            <h1>INVOICE</h1>

            <h2>${escapeHTML(data.businessName)}</h2>

            <div class="details">
                <div>
                    <strong>Bill To:</strong><br>
                    ${escapeHTML(data.customerName)}
                </div>

                <div>
                    <strong>Invoice Date:</strong> ${escapeHTML(data.invoiceDate)}<br>
                    <strong>Due Date:</strong> ${escapeHTML(data.dueDate)}
                </div>
            </div>

            <table>
                <thead>
                    <tr>
                        <th>Item</th>
                        <th>Qty</th>
                        <th>Price</th>
                        <th>Total</th>
                    </tr>
                </thead>

                <tbody>${itemRows}</tbody>
            </table>

            <div class="totals">
                <p><span>Subtotal</span><span>${formatCurrency(data.subtotal)}</span></p>
                <p><span>Discount</span><span>${formatCurrency(data.discountAmount)}</span></p>
                <p><span>GST</span><span>${formatCurrency(data.taxAmount)}</span></p>
                <p class="grand-total">
                    <span>Total</span><span>${formatCurrency(data.total)}</span>
                </p>
            </div>

            <p style="margin-top:50px;text-align:center;">
                Thank you for your business!
            </p>

            <script>
                window.onload = function() {
                    window.print();
                };
            <\/script>
        </body>
        </html>
    `);

    printWindow.document.close();
}

document.getElementById("downloadInvoiceBtn")
    .addEventListener("click", downloadInvoicePDF);


// 20. TEMPLATE SELECTION

const templateButtons = document.querySelectorAll("[data-template]");

function selectTemplate(templateName) {
    templateButtons.forEach(item => {
        item.classList.toggle(
            "selected",
            item.dataset.template === templateName
        );
    });

    localStorage.setItem("invoiceProTemplate", templateName);
}

templateButtons.forEach(template => {
    template.addEventListener("click", () => {
        selectTemplate(template.dataset.template);
    });
});

const savedTemplate = localStorage.getItem("invoiceProTemplate");

if (savedTemplate) {
    selectTemplate(savedTemplate);
}



// 21. INITIALIZE APPLICATION
addInvoiceItem();

renderInvoices();
updateDashboardStats();
createRevenueChart();
