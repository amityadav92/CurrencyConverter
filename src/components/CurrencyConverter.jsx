import React, { useState, useEffect } from "react";
import Select from "react-select";
import "./CurrencyConverter.css";

function CurrencyConverter() {
  const [amount, setAmount] = useState(1);
  const [fromCurrency, setFromCurrency] = useState("USD");
  const [toCurrency, setToCurrency] = useState("INR");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [dashboardRates, setDashboardRates] = useState([]);
  const [ratesLoading, setRatesLoading] = useState(false);
  const [ratesError, setRatesError] = useState("");
  const [ratesDate, setRatesDate] = useState("");

  const [currencies, setCurrencies] = useState([
    { iso_code: "USD", name: "US Dollar" },
    { iso_code: "INR", name: "Indian Rupee" },
    { iso_code: "EUR", name: "Euro" },
    { iso_code: "GBP", name: "British Pound" },
    { iso_code: "JPY", name: "Japanese Yen" }
  ]);

  const [history, setHistory] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("conversionHistory")) || [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    const fetchCurrencies = async () => {
      try {
        const response = await fetch(
          "https://api.frankfurter.dev/v2/currencies"
        );

        if (!response.ok) {
          throw new Error("Unable to load currencies");
        }

        const data = await response.json();

        const currencyList = data.sort((a, b) =>
          a.name.localeCompare(b.name)
        );

        setCurrencies(currencyList);

      } catch (err) {
        console.error(err.message);
      }
    };

    fetchCurrencies();
  }, []);

  useEffect(() => {
    localStorage.setItem(
      "conversionHistory",
      JSON.stringify(history)
    );
  }, [history]);

  const fetchDashboardRates = async () => {
    try {
      setRatesLoading(true);
      setRatesError("");

      const response = await fetch(
        "https://api.frankfurter.dev/v2/rates?base=USD&quotes=INR,EUR,GBP,JPY,CAD,AUD,CHF"
      );

      if (!response.ok) {
        throw new Error("Unable to fetch exchange rates");
      }

      const data = await response.json();

      setDashboardRates(data);

      if (data.length > 0) {
        setRatesDate(data[0].date);
      }

    } catch (err) {
      setRatesError(err.message);
    } finally {
      setRatesLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardRates();
  }, []);

  const currencyOptions = currencies.map((currency) => ({
    value: currency.iso_code,
    label: `${currency.iso_code} - ${currency.name}`
  }));

  const addToHistory = (convertedAmount, rate, date) => {
    const newRecord = {
      id: Date.now(),
      amount: Number(amount),
      fromCurrency,
      toCurrency,
      convertedAmount,
      rate,
      date,
      savedAt: new Date().toLocaleString()
    };

    setHistory((previousHistory) =>
      [newRecord, ...previousHistory].slice(0, 10)
    );
  };

  const handleConvert = async () => {
    if (
      amount === "" ||
      !Number.isFinite(Number(amount)) ||
      Number(amount) <= 0
    ) {
      setError("Please enter a valid amount");
      setResult(null);
      return;
    }

    try {
      setLoading(true);
      setError("");
      setResult(null);

      if (fromCurrency === toCurrency) {
        const sameCurrencyResult = {
          amount: Number(amount),
          rate: 1,
          date: "Same Currency"
        };

        setResult(sameCurrencyResult);

        addToHistory(
          sameCurrencyResult.amount,
          sameCurrencyResult.rate,
          sameCurrencyResult.date
        );

        return;
      }

      const response = await fetch(
        `https://api.frankfurter.dev/v2/rate/${fromCurrency}/${toCurrency}`
      );

      if (!response.ok) {
        throw new Error("Unable to fetch exchange rate");
      }

      const data = await response.json();

      const convertedAmount = Number(amount) * data.rate;

      const conversionResult = {
        amount: convertedAmount,
        rate: data.rate,
        date: data.date
      };

      setResult(conversionResult);

      addToHistory(
        convertedAmount,
        data.rate,
        data.date
      );

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSwap = () => {
    setFromCurrency(toCurrency);
    setToCurrency(fromCurrency);
    setResult(null);
    setError("");
  };

  const handleClearHistory = () => {
    setHistory([]);
  };

  return (
    <div className="converter-container">

      <div className="converter-card">

        <h1>Currency Converter</h1>
        <p>Convert your currency easily</p>

        <div className="input-group">
          <label>Enter Amount</label>

          <input
            type="number"
            min="0"
            step="any"
            value={amount}
            onChange={(e) => {
              setAmount(e.target.value);
              setResult(null);
              setError("");
            }}
            placeholder="Enter amount"
          />
        </div>

        <div className="currency-group">

          <div className="input-group">
            <label>From</label>

            <Select
              className="currency-select"
              classNamePrefix="currency-select"
              options={currencyOptions}
              value={
                currencyOptions.find(
                  (currency) => currency.value === fromCurrency
                ) || null
              }
              onChange={(selected) => {
                if (selected) {
                  setFromCurrency(selected.value);
                  setResult(null);
                  setError("");
                }
              }}
              placeholder="Search currency..."
              isSearchable
              noOptionsMessage={() => "No currency found"}
            />
          </div>

          <button
            type="button"
            className="swap-button"
            onClick={handleSwap}
            aria-label="Swap currencies"
          >
            ⇄
          </button>

          <div className="input-group">
            <label>To</label>

            <Select
              className="currency-select"
              classNamePrefix="currency-select"
              options={currencyOptions}
              value={
                currencyOptions.find(
                  (currency) => currency.value === toCurrency
                ) || null
              }
              onChange={(selected) => {
                if (selected) {
                  setToCurrency(selected.value);
                  setResult(null);
                  setError("");
                }
              }}
              placeholder="Search currency..."
              isSearchable
              noOptionsMessage={() => "No currency found"}
            />
          </div>

        </div>

        <button
          type="button"
          className="convert-button"
          onClick={handleConvert}
          disabled={loading}
        >
          {loading ? "Converting..." : "Convert Currency"}
        </button>

        <div className="result">

          <h2>Conversion Result</h2>

          {error && (
            <p className="error-message">{error}</p>
          )}

          {result ? (
            <>
              <h2>
                {new Intl.NumberFormat("en-US", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2
                }).format(result.amount)} {toCurrency}
              </h2>

              <p>
                1 {fromCurrency} = {Number(result.rate).toFixed(4)} {toCurrency}
              </p>

              <p>
                Rate Date: {result.date}
              </p>
            </>
          ) : (
            !error && <p>Converted amount will appear here</p>
          )}

        </div>

        <div className="history-section">

          <div className="history-header">
            <h2>Recent Conversion History</h2>

            {history.length > 0 && (
              <button
                type="button"
                className="clear-history-button"
                onClick={handleClearHistory}
              >
                Clear History
              </button>
            )}
          </div>

          {history.length === 0 ? (
            <p className="empty-history">
              No conversion history available
            </p>
          ) : (
            <div className="history-list">

              {history.map((item) => (
                <div className="history-item" key={item.id}>

                  <div className="history-details">
                    <h3>
                      {item.amount} {item.fromCurrency}
                      <span> → </span>
                      {item.toCurrency}
                    </h3>

                    <p>
                      Converted Amount:{" "}
                      {new Intl.NumberFormat("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                      }).format(item.convertedAmount)}{" "}
                      {item.toCurrency}
                    </p>

                    <p>
                      Rate: {Number(item.rate).toFixed(4)}
                    </p>

                    <small>
                      {item.savedAt}
                    </small>
                  </div>

                </div>
              ))}

            </div>
          )}

        </div>

        <div className="rates-section">

          <div className="rates-header">
            <div>
              <h2>Exchange Rate Dashboard</h2>
              <p>Popular currency exchange rates</p>
            </div>

            <button
              type="button"
              className="refresh-button"
              onClick={fetchDashboardRates}
              disabled={ratesLoading}
            >
              {ratesLoading ? "Updating..." : "↻ Refresh"}
            </button>
          </div>

          {ratesError && (
            <p className="error-message">{ratesError}</p>
          )}

          {ratesLoading && dashboardRates.length === 0 ? (
            <p className="rates-message">
              Loading exchange rates...
            </p>
          ) : (
            <div className="rates-grid">

              {dashboardRates.map((item) => (
                <div className="rate-card" key={item.quote}>

                  <div className="rate-currency">
                    <h3>{item.quote}</h3>
                    <span>USD / {item.quote}</span>
                  </div>

                  <h2>
                    {Number(item.rate).toFixed(4)}
                  </h2>

                  <p>
                    1 USD = {Number(item.rate).toFixed(4)} {item.quote}
                  </p>

                </div>
              ))}

            </div>
          )}

          {ratesDate && (
            <p className="rates-date">
              Last Updated: {ratesDate}
            </p>
          )}

        </div>

      </div>

    </div>
  );
}

export default CurrencyConverter;
