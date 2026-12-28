import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import "./Dealers.css";
import Header from '../Header/Header';

const PostReview = () => {
  const { id } = useParams();
  const [dealer, setDealer] = useState(null);
  const [cars, setCars] = useState([]);
  const [review, setReview] = useState("");
  const [date, setDate] = useState("");
  const [car, setCar] = useState("");
  const [year, setYear] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const username = sessionStorage.getItem("username");
  const today = new Date().toLocaleDateString("en-CA"); // yyyy-mm-dd

  useEffect(() => {
    const load = async () => {
      try {
        const [dealerRes, carsRes] = await Promise.all([
          fetch(`/djangoapp/dealer/${id}`),
          fetch("/djangoapp/get_cars"),
        ]);
        const dealerData = await dealerRes.json();
        const carsData = await carsRes.json();
        if (dealerData.status !== 200) throw new Error(dealerData.message);
        setDealer(dealerData.dealer[0]);
        setCars(carsData.CarModels);
      } catch (e) {
        setError("The review form could not be loaded. Please try again later.");
      }
    };
    load();
  }, [id]);

  const submit = async (e) => {
    e.preventDefault();
    if (!review.trim()) {
      setError("Please write your review.");
      return;
    }
    setError("");
    setSending(true);
    const chosen = cars[Number(car)];
    try {
      const res = await fetch("/djangoapp/add_review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: username,
          dealership: Number(id),
          review: review.trim(),
          purchase: true,
          purchase_date: date,
          car_make: chosen.CarMake,
          car_model: chosen.CarModel,
          car_year: Number(year),
        }),
      });
      const data = await res.json();
      if (data.status === 200) {
        window.location.href = `/dealer/${id}`;
        return;
      }
      setError(data.status === 403
        ? "Your session has ended. Please log in again."
        : "Your review could not be posted. Please try again.");
    } catch (e2) {
      setError("Your review could not be posted. Please try again.");
    }
    setSending(false);
  };

  return (
    <div>
      <Header />
      <main className="dl-page">
        <a className="dl-link" href={`/dealer/${id}`}>&larr; Back to dealership</a>
        <h1 className="dl-title">Write a review</h1>
        {dealer && <p className="dl-muted">{dealer.full_name}, {dealer.city}</p>}

        {!username ? (
          <div className="dl-panel dl-message">
            <p>You need to log in before posting a review.</p>
            <a className="dl-button" href="/login">Log in</a>
          </div>
        ) : (
          <form className="dl-panel dl-form" onSubmit={submit}>
            <label className="dl-field">
              Your review
              <textarea
                className="dl-control"
                rows="6"
                required
                placeholder="How was your experience?"
                value={review}
                onChange={(e) => setReview(e.target.value)}
              />
            </label>

            <label className="dl-field">
              Car make and model
              <select className="dl-control" required value={car} onChange={(e) => setCar(e.target.value)}>
                <option value="" disabled>Choose a car</option>
                {cars.map((item, index) => (
                  <option key={index} value={index}>{item.CarMake} {item.CarModel}</option>
                ))}
              </select>
            </label>

            <div className="dl-pair">
              <label className="dl-field">
                Car year
                <input
                  type="number"
                  className="dl-control"
                  required
                  min="2015"
                  max="2023"
                  placeholder="2015 to 2023"
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                />
              </label>
              <label className="dl-field">
                Purchase date
                <input
                  type="date"
                  className="dl-control"
                  required
                  max={today}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </label>
            </div>

            {error && <p className="dl-error" role="alert">{error}</p>}
            <div className="dl-actions">
              <button type="submit" className="dl-button" disabled={sending || !dealer}>
                {sending ? "Posting..." : "Post review"}
              </button>
              <a className="dl-button dl-button-plain" href={`/dealer/${id}`}>Cancel</a>
            </div>
          </form>
        )}
        {!username && error && <p className="dl-error">{error}</p>}
      </main>
    </div>
  );
};

export default PostReview;
