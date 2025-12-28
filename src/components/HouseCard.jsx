import React from "react";

const HouseCard = ({ house }) => {
  return (
    <div className="house-card">
      <img src={house.image} alt={house.title} />
      <div className="house-info">
        <h2>{house.title}</h2>
        <p>Location: {house.location}</p>
        <p>Price: ₹{house.price}</p>
        <button className="rent-btn">Rent Now</button>
      </div>
    </div>
  );
};

export default HouseCard;
