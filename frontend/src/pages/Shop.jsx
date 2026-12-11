import React from "react";
import { Link } from "react-router-dom";

const ROOT = "/assets/collections/premiere-collection/produits";

const PRODUCTS = [
  { name: "T-shirt YR", color: "Noir", front: "tshirt_face.png", back: "tshirt_dos.png", detail: "Logo YR sur la poitrine · étoiles brodées sur les manches", number: "01" },
  { name: "T-shirt YR", color: "Blanc", front: "tshirt_face_blanc.png", back: "tshirt_dos_blanc.png", detail: "Logo YR contrasté · signature au dos", number: "02" },
  { name: "Casquette YR", color: "Noir", front: "casquette_face.png", back: "casquette_cote.png", detail: "Logo YR brodé · signature YUREI sur le côté", number: "03" },
  { name: "Casquette YR", color: "Blanc", front: "casquette_face_blanche.png", back: "casquette_cote_blanche.png", detail: "Logo YR brodé · signature YUREI sur le côté", number: "04" },
];

export default function Shop() {
  return (
    <main className="y-shop" data-testid="shop-page">
      <header className="y-shop__header">
        <p className="y-kicker">YUREI · Collection 001</p>
        <h1>Le vestiaire<br /><em>essentiel.</em></h1>
        <p>Quatre pièces. Deux coloris. Une signature.</p>
      </header>
      <section className="y-shop__grid" aria-label="Produits de la première collection">
        {PRODUCTS.map((product) => (
          <article className="y-shop__item" key={product.number}>
            <div className="y-shop__visual">
              <img src={`${ROOT}/${product.front}`} alt={`${product.name} ${product.color}, vue de face`} />
              <img className="y-shop__back" src={`${ROOT}/${product.back}`} alt={`${product.name} ${product.color}, vue arrière ou de côté`} />
              <span>{product.number} / 04</span>
            </div>
            <div className="y-shop__caption">
              <div><h2>{product.name}</h2><p>{product.color}</p></div>
              <span>YR</span>
            </div>
            <p className="y-shop__detail">{product.detail}</p>
          </article>
        ))}
      </section>
      <footer className="y-shop__footer">
        <span>PREMIÈRE COLLECTION</span>
        <Link to="/">Retour à l’accueil ↗</Link>
      </footer>
    </main>
  );
}
