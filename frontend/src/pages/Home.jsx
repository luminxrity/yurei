import React from "react";
import { Link } from "react-router-dom";

const ROOT = "/assets/collections/premiere-collection/produits";

const PRODUCTS = [
  {
    name: "T-shirt YR",
    color: "Noir",
    front: "tshirt_face.png",
    back: "tshirt_dos.png",
    detail: "Logo YR sur la poitrine · étoiles brodées sur les manches",
    number: "01",
  },
  {
    name: "T-shirt YR",
    color: "Blanc",
    front: "tshirt_face_blanc.png",
    back: "tshirt_dos_blanc.png",
    detail: "Logo YR contrasté · signature au dos",
    number: "02",
  },
  {
    name: "Casquette YR",
    color: "Noir",
    front: "casquette_face.png",
    back: "casquette_cote.png",
    detail: "Logo YR brodé · signature YUREI sur le côté",
    number: "03",
  },
  {
    name: "Casquette YR",
    color: "Blanc",
    front: "casquette_face_blanche.png",
    back: "casquette_cote_blanche.png",
    detail: "Logo YR brodé · signature YUREI sur le côté",
    number: "04",
  },
];

function ProductTile({ product }) {
  return (
    <Link to="/shop" className="y-product group block" aria-label={`${product.name} ${product.color} — voir la collection`}>
      <div className="y-product__visual">
        <img
          src={`${ROOT}/${product.front}`}
          alt={`${product.name} ${product.color}, vue de face`}
          loading="lazy"
          className="y-product__image y-product__image--front"
        />
        <img
          src={`${ROOT}/${product.back}`}
          alt={`${product.name} ${product.color}, vue arrière ou de côté`}
          loading="lazy"
          className="y-product__image y-product__image--back"
        />
        <span className="y-product__number">{product.number} / 04</span>
        <span className="y-product__view">Survoler pour voir les détails</span>
      </div>
      <div className="y-product__caption">
        <div>
          <h3>{product.name}</h3>
          <p>{product.color}</p>
        </div>
        <span className="y-product__arrow" aria-hidden="true">↗</span>
      </div>
      <p className="y-product__detail">{product.detail}</p>
    </Link>
  );
}

function Hero() {
  return (
    <section className="y-hero" data-testid="hero">
      <div className="y-hero__grain" aria-hidden="true" />
      <div className="y-hero__topline">
        <span>YUREI — PREMIÈRE COLLECTION</span>
        <span>EST. MMXXIV</span>
      </div>
      <div className="y-hero__content">
        <div className="y-hero__copy">
          <p className="y-kicker">Collection 001 · Noir / Blanc</p>
          <h1>THE<br /><em>YUREI</em><br />UNIFORM.</h1>
          <p className="y-hero__description">
            Deux essentiels. Deux contrastes.<br />
            Une même signature.
          </p>
          <a href="#collection" className="y-hero__cta">
            Découvrir la collection <span aria-hidden="true">↓</span>
          </a>
        </div>
        <div className="y-hero__product">
          <img
            src={`${ROOT}/tshirt_face.png`}
            alt="T-shirt YUREI noir, vue de face"
            fetchPriority="high"
          />
          <span className="y-hero__product-label">YR / 001</span>
        </div>
      </div>
      <div className="y-hero__bottomline">
        <span>LESS, BUT BETTER.</span>
        <span>01 — 04</span>
      </div>
    </section>
  );
}

function Collection() {
  return (
    <section id="collection" className="y-collection" data-testid="selection-section">
      <div className="y-section-heading">
        <div>
          <p className="y-kicker">La première collection</p>
          <h2>Les pièces.</h2>
        </div>
        <p className="y-section-note">Quatre déclinaisons.<br />Aucun détail superflu.</p>
      </div>
      <div className="y-product-grid">
        {PRODUCTS.map((product) => <ProductTile key={product.number} product={product} />)}
      </div>
      <div className="y-collection-footer">
        <span>YUREI / COLLECTION 001</span>
        <Link to="/shop">Accéder à la boutique <span aria-hidden="true">↗</span></Link>
      </div>
    </section>
  );
}

function Closing() {
  return (
    <section className="y-closing">
      <img src="/assets/brand/logo-xr.png" alt="" aria-hidden="true" />
      <p className="y-kicker">YUREI · 001</p>
      <h2>Wear the mark.<br /><em>Keep it simple.</em></h2>
      <Link to="/shop" className="y-closing__link">Explorer la boutique <span aria-hidden="true">↗</span></Link>
    </section>
  );
}

export default function Home() {
  return (
    <div className="y-home" data-testid="home-page">
      <Hero />
      <Collection />
      <Closing />
    </div>
  );
}
