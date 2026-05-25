/**
 * Currency Converter Application
 * 
 * This application uses the Frankfurter API to convert currencies
 * in real-time with a modern, responsive UI.
 * 
 * API Documentation: https://frankfurter.dev/
 */

// ============================================
// Configuration & Constants
// ============================================

// Frankfurter API base URL (v2 API - updated in 2026)
const API_BASE_URL = 'https://api.frankfurter.dev';

// Currency data with symbols and country codes for flags
// Using flagcdn.com for flag images
const CURRENCIES = {
    USD: { name: 'US Dollar', symbol: '$', country: 'us' },
    EUR: { name: 'Euro', symbol: '€', country: 'eu' },
    GBP: { name: 'British Pound', symbol: '£', country: 'gb' },
    JPY: { name: 'Japanese Yen', symbol: '¥', country: 'jp' },
    AUD: { name: 'Australian Dollar', symbol: 'A$', country: 'au' },
    CAD: { name: 'Canadian Dollar', symbol: 'C$', country: 'ca' },
    CHF: { name: 'Swiss Franc', symbol: 'Fr', country: 'ch' },
    CNY: { name: 'Chinese Yuan', symbol: '¥', country: 'cn' },
    INR: { name: 'Indian Rupee', symbol: '₹', country: 'in' },
    NZD: { name: 'New Zealand Dollar', symbol: 'NZ$', country: 'nz' },
    SGD: { name: 'Singapore Dollar', symbol: 'S$', country: 'sg' },
    HKD: { name: 'Hong Kong Dollar', symbol: 'HK$', country: 'hk' },
    KRW: { name: 'South Korean Won', symbol: '₩', country: 'kr' },
    SEK: { name: 'Swedish Krona', symbol: 'kr', country: 'se' },
    NOK: { name: 'Norwegian Krone', symbol: 'kr', country: 'no' },
    DKK: { name: 'Danish Krone', symbol: 'kr', country: 'dk' },
    ZAR: { name: 'South African Rand', symbol: 'R', country: 'za' },
    MXN: { name: 'Mexican Peso', symbol: '$', country: 'mx' },
    BRL: { name: 'Brazilian Real', symbol: 'R$', country: 'br' },
    PLN: { name: 'Polish Złoty', symbol: 'zł', country: 'pl' },
    THB: { name: 'Thai Baht', symbol: '฿', country: 'th' },
    MYR: { name: 'Malaysian Ringgit', symbol: 'RM', country: 'my' },
    IDR: { name: 'Indonesian Rupiah', symbol: 'Rp', country: 'id' },
    PHP: { name: 'Philippine Peso', symbol: '₱', country: 'ph' },
    CZK: { name: 'Czech Koruna', symbol: 'Kč', country: 'cz' },
    HUF: { name: 'Hungarian Forint', symbol: 'Ft', country: 'hu' },
    ILS: { name: 'Israeli Shekel', symbol: '₪', country: 'il' },
    TRY: { name: 'Turkish Lira', symbol: '₺', country: 'tr' },
    RON: { name: 'Romanian Leu', symbol: 'lei', country: 'ro' },
    BGN: { name: 'Bulgarian Lev', symbol: 'лв', country: 'bg' },
    ISK: { name: 'Icelandic Króna', symbol: 'kr', country: 'is' }
};

// Default selected currencies
const DEFAULT_FROM = 'USD';
const DEFAULT_TO = 'EUR';

// Debounce delay in milliseconds
const DEBOUNCE_DELAY = 300;

// ============================================
// DOM Element References
// ============================================

// Get references to all interactive elements
const elements = {
    // Theme
    themeToggle: document.getElementById('themeToggle'),
    
    // Input elements
    amountInput: document.getElementById('amount'),
    currencySymbol: document.getElementById('currencySymbol'),
    fromCurrency: document.getElementById('fromCurrency'),
    toCurrency: document.getElementById('toCurrency'),
    fromFlag: document.getElementById('fromFlag'),
    toFlag: document.getElementById('toFlag'),
    
    // Buttons
    swapBtn: document.getElementById('swapBtn'),
    
    // Display elements
    loader: document.getElementById('loader'),
    resultSection: document.getElementById('resultSection'),
    resultAmount: document.getElementById('resultAmount'),
    resultCurrency: document.getElementById('resultCurrency'),
    exchangeRate: document.getElementById('exchangeRate'),
    errorMessage: document.getElementById('errorMessage'),
    errorText: document.getElementById('errorText'),
    lastUpdated: document.getElementById('lastUpdated'),
    updateTime: document.getElementById('updateTime')
};

// ============================================
// State Management
// ============================================

// Application state object
const state = {
    fromCurrency: DEFAULT_FROM,
    toCurrency: DEFAULT_TO,
    amount: 1000,
    exchangeRates: {},       // Cached exchange rates
    lastFetchedBase: null,   // Last base currency used for fetching
    isLoading: false,
    hasError: false
};

// ============================================
// Utility Functions
// ============================================

/**
 * Creates a debounced version of a function
 * Prevents excessive API calls during rapid input
 * 
 * @param {Function} func - The function to debounce
 * @param {number} delay - Delay in milliseconds
 * @returns {Function} Debounced function
 */
function debounce(func, delay) {
    let timeoutId;
    return function (...args) {
        // Clear any existing timeout
        clearTimeout(timeoutId);
        // Set a new timeout
        timeoutId = setTimeout(() => func.apply(this, args), delay);
    };
}

/**
 * Formats a number with proper separators and decimal places
 * 
 * @param {number} num - The number to format
 * @param {string} currency - Currency code for formatting
 * @returns {string} Formatted number string
 */
function formatNumber(num, currency = 'USD') {
    // Handle edge cases
    if (isNaN(num) || num === null || num === undefined) {
        return '0.00';
    }
    
    // Determine decimal places based on currency
    // Some currencies like JPY don't use decimals
    const noDecimalCurrencies = ['JPY', 'KRW', 'IDR', 'VND'];
    const decimals = noDecimalCurrencies.includes(currency) ? 0 : 2;
    
    // Format with locale-aware separators
    return new Intl.NumberFormat('en-US', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals
    }).format(num);
}

/**
 * Gets the flag URL for a currency
 * 
 * @param {string} currencyCode - The currency code
 * @returns {string} URL to the flag image
 */
function getFlagUrl(currencyCode) {
    const currency = CURRENCIES[currencyCode];
    if (!currency) return '';
    // Using flagcdn.com for reliable flag images
    return `https://flagcdn.com/w40/${currency.country}.png`;
}

/**
 * Shows or hides the loading state
 * 
 * @param {boolean} isLoading - Whether to show loading state
 */
function setLoadingState(isLoading) {
    state.isLoading = isLoading;
    
    if (isLoading) {
        elements.loader.classList.add('active');
        elements.resultSection.classList.remove('active');
        elements.errorMessage.classList.remove('active');
    } else {
        elements.loader.classList.remove('active');
    }
}

/**
 * Shows an error message to the user
 * 
 * @param {string} message - The error message to display
 */
function showError(message) {
    state.hasError = true;
    elements.errorText.textContent = message;
    elements.errorMessage.classList.add('active');
    elements.resultSection.classList.remove('active');
}

/**
 * Hides any visible error message
 */
function hideError() {
    state.hasError = false;
    elements.errorMessage.classList.remove('active');
}

/**
 * Updates the last updated timestamp
 */
function updateTimestamp() {
    const now = new Date();
    const timeString = now.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
    });
    elements.updateTime.textContent = timeString;
}

// ============================================
// Theme Management
// ============================================

/**
 * Initializes the theme based on user preference or system setting
 */
function initTheme() {
    // Check for saved theme preference
    const savedTheme = localStorage.getItem('theme');
    
    if (savedTheme) {
        // Use saved preference
        document.documentElement.setAttribute('data-theme', savedTheme);
    } else {
        // Check system preference
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        document.documentElement.setAttribute('data-theme', prefersDark ? 'dark' : 'light');
    }
}

/**
 * Toggles between light and dark themes
 */
function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    
    // Apply new theme
    document.documentElement.setAttribute('data-theme', newTheme);
    
    // Save preference
    localStorage.setItem('theme', newTheme);
}

// ============================================
// Currency Dropdown Population
// ============================================

/**
 * Populates the currency dropdown menus with available currencies
 */
function populateCurrencyDropdowns() {
    // Clear existing options
    elements.fromCurrency.innerHTML = '';
    elements.toCurrency.innerHTML = '';
    
    // Create options for each currency
    Object.entries(CURRENCIES).forEach(([code, data]) => {
        // Create option for "From" dropdown
        const fromOption = document.createElement('option');
        fromOption.value = code;
        fromOption.textContent = `${code} - ${data.name}`;
        fromOption.selected = code === DEFAULT_FROM;
        elements.fromCurrency.appendChild(fromOption);
        
        // Create option for "To" dropdown
        const toOption = document.createElement('option');
        toOption.value = code;
        toOption.textContent = `${code} - ${data.name}`;
        toOption.selected = code === DEFAULT_TO;
        elements.toCurrency.appendChild(toOption);
    });
    
    // Update flags and currency symbol
    updateCurrencyDisplay();
}

/**
 * Updates the flag images and currency symbol based on current selection
 */
function updateCurrencyDisplay() {
    const fromCode = elements.fromCurrency.value;
    const toCode = elements.toCurrency.value;
    
    // Update flags
    elements.fromFlag.src = getFlagUrl(fromCode);
    elements.fromFlag.alt = `${fromCode} flag`;
    elements.toFlag.src = getFlagUrl(toCode);
    elements.toFlag.alt = `${toCode} flag`;
    
    // Update currency symbol in input
    if (CURRENCIES[fromCode]) {
        elements.currencySymbol.textContent = CURRENCIES[fromCode].symbol;
    }
    
    // Update result currency label
    elements.resultCurrency.textContent = toCode;
}

// ============================================
// API Functions
// ============================================

/**
 * Fetches exchange rate for a specific currency pair from the Frankfurter API v2
 * 
 * @param {string} baseCurrency - The base currency code
 * @param {string} quoteCurrency - The target currency code
 * @returns {Promise<number>} The exchange rate
 */
async function fetchExchangeRate(baseCurrency, quoteCurrency) {
    // Use the v2 rate endpoint for single pair conversion
    const url = `${API_BASE_URL}/v2/rate/${baseCurrency}/${quoteCurrency}`;
    
    try {
        // Make the API request
        const response = await fetch(url);
        
        // Check if the response is OK
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        // Parse the JSON response
        const data = await response.json();
        
        // Return the rate value
        return data.rate;
    } catch (error) {
        // Log the error for debugging
        console.error('[v0] Error fetching exchange rate:', error);
        throw error;
    }
}

/**
 * Converts the currency based on current inputs
 */
async function convertCurrency() {
    // Get current values
    const fromCode = elements.fromCurrency.value;
    const toCode = elements.toCurrency.value;
    const amount = parseFloat(elements.amountInput.value) || 0;
    
    // Update state
    state.fromCurrency = fromCode;
    state.toCurrency = toCode;
    state.amount = amount;
    
    // Handle same currency case
    if (fromCode === toCode) {
        displayResult(amount, 1);
        return;
    }
    
    // Show loading state
    setLoadingState(true);
    hideError();
    
    try {
        // Fetch the exchange rate for this specific pair
        const rate = await fetchExchangeRate(fromCode, toCode);
        
        if (rate === undefined || rate === null) {
            throw new Error(`Exchange rate not available for ${fromCode}/${toCode}`);
        }
        
        // Calculate and display the result
        const convertedAmount = amount * rate;
        displayResult(convertedAmount, rate);
        
        // Update timestamp
        updateTimestamp();
        
    } catch (error) {
        // Show error message
        showError('Unable to fetch exchange rates. Please check your connection and try again.');
        console.error('[v0] Conversion error:', error);
    } finally {
        // Hide loading state
        setLoadingState(false);
    }
}

/**
 * Displays the conversion result
 * 
 * @param {number} convertedAmount - The converted amount
 * @param {number} rate - The exchange rate used
 */
function displayResult(convertedAmount, rate) {
    const fromCode = state.fromCurrency;
    const toCode = state.toCurrency;
    
    // Format and display the converted amount
    elements.resultAmount.textContent = formatNumber(convertedAmount, toCode);
    elements.resultCurrency.textContent = toCode;
    
    // Display the exchange rate
    const formattedRate = rate.toFixed(6).replace(/\.?0+$/, '');
    elements.exchangeRate.textContent = `1 ${fromCode} = ${formattedRate} ${toCode}`;
    
    // Show the result section with animation
    elements.resultSection.classList.add('active');
}

// ============================================
// Event Handlers
// ============================================

/**
 * Handles the swap currencies button click
 */
function handleSwap() {
    // Get current values
    const fromValue = elements.fromCurrency.value;
    const toValue = elements.toCurrency.value;
    
    // Swap the values
    elements.fromCurrency.value = toValue;
    elements.toCurrency.value = fromValue;
    
    // Update display
    updateCurrencyDisplay();
    
    // Trigger conversion
    convertCurrency();
}

/**
 * Handles currency selection change
 */
function handleCurrencyChange() {
    updateCurrencyDisplay();
    convertCurrency();
}

/**
 * Debounced version of convertCurrency for input events
 */
const debouncedConvert = debounce(convertCurrency, DEBOUNCE_DELAY);

/**
 * Handles amount input changes
 */
function handleAmountInput() {
    // Validate input - prevent negative numbers
    const value = parseFloat(elements.amountInput.value);
    if (value < 0) {
        elements.amountInput.value = 0;
    }
    
    // Convert with debounce to prevent excessive API calls
    debouncedConvert();
}

// ============================================
// Event Listeners Setup
// ============================================

/**
 * Sets up all event listeners for the application
 */
function setupEventListeners() {
    // Theme toggle
    elements.themeToggle.addEventListener('click', toggleTheme);
    
    // Amount input
    elements.amountInput.addEventListener('input', handleAmountInput);
    
    // Currency selection
    elements.fromCurrency.addEventListener('change', handleCurrencyChange);
    elements.toCurrency.addEventListener('change', handleCurrencyChange);
    
    // Swap button
    elements.swapBtn.addEventListener('click', handleSwap);
    
    // Handle system theme changes
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
        // Only update if no saved preference
        if (!localStorage.getItem('theme')) {
            document.documentElement.setAttribute('data-theme', e.matches ? 'dark' : 'light');
        }
    });
    
    // Keyboard accessibility for swap button
    elements.swapBtn.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleSwap();
        }
    });
}

// ============================================
// Initialization
// ============================================

/**
 * Initializes the application
 */
function init() {
    console.log('[v0] Initializing Currency Converter...');
    
    // Initialize theme
    initTheme();
    
    // Populate currency dropdowns
    populateCurrencyDropdowns();
    
    // Setup event listeners
    setupEventListeners();
    
    // Perform initial conversion
    convertCurrency();
    
    console.log('[v0] Currency Converter initialized successfully!');
}

// Run initialization when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
