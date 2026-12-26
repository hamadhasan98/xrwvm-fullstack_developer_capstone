import React, { useState } from "react";

import "./Register.css";
import Header from "../Header/Header";
import userIcon from "../assets/person.png";
import emailIcon from "../assets/email.png";
import passwordIcon from "../assets/password.png";

const fields = [
  { name: "userName", label: "Username", type: "text", icon: userIcon },
  { name: "firstName", label: "First Name", type: "text", icon: userIcon },
  { name: "lastName", label: "Last Name", type: "text", icon: userIcon },
  { name: "email", label: "Email", type: "email", icon: emailIcon },
  { name: "password", label: "Password", type: "password", icon: passwordIcon },
];

const Register = () => {
  const [form, setForm] = useState({
    userName: "",
    firstName: "",
    lastName: "",
    email: "",
    password: "",
  });

  const register = async (e) => {
    e.preventDefault();

    const res = await fetch(window.location.origin + "/djangoapp/register", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(form),
    });

    const json = await res.json();
    if (json.status === "Authenticated") {
      sessionStorage.setItem("username", json.userName);
      window.location.href = window.location.origin;
    } else if (json.error === "Already Registered") {
      alert("A user with this username is already registered.");
    } else {
      alert(json.error || "The user could not be registered.");
    }
  };

  return (
    <div>
      <Header />
      <div className="register_container">
        <span className="header" style={{ textAlign: "center" }}>Sign Up</span>
        <form onSubmit={register}>
          <div className="inputs">
            {fields.map((field) => (
              <div className="input" key={field.name}>
                <img src={field.icon} className="img_icon" alt="" />
                <input
                  type={field.type}
                  name={field.name}
                  placeholder={field.label}
                  aria-label={field.label}
                  className="input_field"
                  required
                  value={form[field.name]}
                  onChange={(e) => setForm({ ...form, [field.name]: e.target.value })}
                />
              </div>
            ))}
          </div>
          <div className="submit_panel">
            <input className="submit" type="submit" value="Register" />
          </div>
        </form>
      </div>
    </div>
  );
};

export default Register;
