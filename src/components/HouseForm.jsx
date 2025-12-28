import React, { useState } from "react";

const HouseForm = ({ addHouse }) => {
  const [title, setTitle] = useState("");
  const [location, setLocation] = useState("");
  const [price, setPrice] = useState("");
  const [image, setImage] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title || !location || !price || !image) return;
    addHouse({ title, location, price, image });
    setTitle("");
    setLocation("");
    setPrice("");
    setImage("");
  };

  return (
    <form className="house-form" onSubmit={handleSubmit}>
      <input
        type="text"
        placeholder="House Title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />
      <input
        type="text"
        placeholder="Location"
        value={location}
        onChange={(e) => setLocation(e.target.value)}
      />
      <input
        type="number"
        placeholder="Price"
        value={price}
        onChange={(e) => setPrice(e.target.value)}
      />
      <input
        type="text"
        placeholder="Image URL"
        value={image}
        onChange={(e) => setImage(e.target.value)}
      />
      <button type="submit">Add House</button>
    </form>
  );
};

export default HouseForm;
