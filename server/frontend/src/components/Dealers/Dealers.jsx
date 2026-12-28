import React, { useState, useEffect } from 'react';
import "./Dealers.css";
import Header from '../Header/Header';

const Dealers = () => {
  const [dealers, setDealers] = useState([]);
  const [states, setStates] = useState([]);
  const [state, setState] = useState("All");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("loading");
  const isLoggedIn = Boolean(sessionStorage.getItem("username"));

  useEffect(() => {
    // Ignore a slow response if another state has been chosen since
    let current = true;
    const load = async () => {
      setStatus("loading");
      const url = state === "All"
        ? "/djangoapp/get_dealers"
        : "/djangoapp/get_dealers/" + encodeURIComponent(state);
      try {
        const res = await fetch(url);
        const data = await res.json();
        if (!current) return;
        if (data.status !== 200) throw new Error(data.message);
        setDealers(data.dealers);
        if (state === "All") {
          setStates([...new Set(data.dealers.map((d) => d.state))].sort());
        }
        setStatus("ready");
      } catch (error) {
        if (current) setStatus("error");
      }
    };
    load();
    return () => { current = false; };
  }, [state]);

  const term = search.trim().toLowerCase();
  const visible = dealers.filter((d) =>
    `${d.full_name} ${d.city}`.toLowerCase().includes(term));

  return (
    <div>
      <Header />
      <main className="dl-page">
        <h1 className="dl-title">Our Dealerships</h1>
        <p className="dl-muted">
          Choose a dealership to read what customers say about it.
        </p>

        <div className="dl-toolbar">
          <input
            type="search"
            className="dl-control dl-search"
            placeholder="Search by name or city"
            aria-label="Search by name or city"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="dl-control"
            aria-label="Filter by state"
            value={state}
            onChange={(e) => setState(e.target.value)}
          >
            <option value="All">All States</option>
            {states.map((name) => (
              <option key={name} value={name}>{name}</option>
            ))}
          </select>
        </div>

        {status === "loading" && <p className="dl-muted">Loading dealerships...</p>}
        {status === "error" && (
          <p className="dl-error">Dealerships could not be loaded. Please try again later.</p>
        )}
        {status === "ready" && (
          <>
            <p className="dl-muted">
              Showing {visible.length} {visible.length === 1 ? "dealership" : "dealerships"}
            </p>
            <div className="dl-panel dl-scroll">
              <table className="dl-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Dealer Name</th>
                    <th>City</th>
                    <th>Address</th>
                    <th>Zip</th>
                    <th>State</th>
                    {isLoggedIn && <th>Review Dealer</th>}
                  </tr>
                </thead>
                <tbody>
                  {visible.map((dealer) => (
                    <tr key={dealer.id}>
                      <td>{dealer.id}</td>
                      <td>
                        <a className="dl-link" href={`/dealer/${dealer.id}`}>{dealer.full_name}</a>
                      </td>
                      <td>{dealer.city}</td>
                      <td>{dealer.address}</td>
                      <td>{dealer.zip}</td>
                      <td>{dealer.state}</td>
                      {isLoggedIn && (
                        <td>
                          <a className="dl-button dl-button-plain" href={`/postreview/${dealer.id}`}>
                            Post Review
                          </a>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </main>
    </div>
  );
};

export default Dealers;
