import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import "./Dealers.css";
import positive_icon from "../assets/positive.png";
import neutral_icon from "../assets/neutral.png";
import negative_icon from "../assets/negative.png";
import Header from '../Header/Header';

const icons = {
  positive: positive_icon,
  neutral: neutral_icon,
  negative: negative_icon,
};

const Dealer = () => {
  const { id } = useParams();
  const [dealer, setDealer] = useState(null);
  const [reviews, setReviews] = useState(null);
  const [error, setError] = useState("");
  const isLoggedIn = Boolean(sessionStorage.getItem("username"));

  useEffect(() => {
    const load = async (url, onData) => {
      try {
        const res = await fetch(url);
        const data = await res.json();
        if (data.status !== 200) throw new Error(data.message);
        onData(data);
      } catch (e) {
        setError("This information could not be loaded. Please try again later.");
      }
    };
    load(`/djangoapp/dealer/${id}`, (data) => setDealer(data.dealer[0]));
    load(`/djangoapp/reviews/dealer/${id}`, (data) => setReviews(data.reviews));
  }, [id]);

  return (
    <div>
      <Header />
      <main className="dl-page">
        <a className="dl-link" href="/dealers">&larr; All dealerships</a>
        {error && <p className="dl-error">{error}</p>}

        {dealer && (
          <section className="dl-panel dl-hero">
            <div>
              <h1 className="dl-title">{dealer.full_name}</h1>
              <p className="dl-muted">
                {dealer.address}, {dealer.city}, {dealer.state} {dealer.zip}
              </p>
            </div>
            {isLoggedIn ? (
              <a className="dl-button" href={`/postreview/${id}`}>Post Review</a>
            ) : (
              <a className="dl-button dl-button-plain" href="/login">Log in to post a review</a>
            )}
          </section>
        )}

        <h2>Customer reviews</h2>
        {!reviews && !error && <p className="dl-muted">Loading reviews...</p>}
        {reviews && reviews.length === 0 && (
          <div className="dl-panel dl-message">No reviews yet.</div>
        )}
        <div className="dl-reviews">
          {reviews && reviews.map((review) => (
            <article className="dl-panel dl-review" key={review.id}>
              <div className="dl-sentiment">
                <img src={icons[review.sentiment] || neutral_icon} alt="" />
                {review.sentiment}
              </div>
              <p className="dl-review-text">{review.review}</p>
              <p className="dl-muted">
                <strong>{review.name}</strong><br />
                {review.car_make} {review.car_model} {review.car_year}
              </p>
            </article>
          ))}
        </div>
      </main>
    </div>
  );
};

export default Dealer;
