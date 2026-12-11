import React from "react";
import { Link } from "react-router-dom";

const ROOT = "/assets/collections/premiere-collection/produits";
const PRODUCTS = [
  { id:"tee-black", name:"T-shirt YR", color:"Noir", front:"tshirt_face.png", back:"tshirt_dos.png", note:"Logo brodé · étoiles sur les manches" },
  { id:"tee-white", name:"T-shirt YR", color:"Blanc", front:"tshirt_face_blanc.png", back:"tshirt_dos_blanc.png", note:"Logo contrasté · signature au dos" },
  { id:"cap-black", name:"Casquette YR", color:"Noir", front:"casquette_face.png", back:"casquette_cote.png", note:"Logo brodé · signature latérale" },
  { id:"cap-white", name:"Casquette YR", color:"Blanc", front:"casquette_face_blanche.png", back:"casquette_cote_blanche.png", note:"Logo brodé · signature latérale" },
];

function Product({ product, index }) {
  return <article className="y-shop-product">
    <div className="y-shop-product__image">
      <img src={ROOT+"/"+product.front} alt={product.name+" "+product.color+" — face"} />
      <img className="y-shop-product__alternate" src={ROOT+"/"+product.back} alt={product.name+" "+product.color+" — autre vue"} />
      <span>0{index+1} / 04</span>
    </div>
    <div className="mt-4 flex justify-between gap-3"><div><h2 className="text-sm font-medium">{product.name}</h2><p className="mt-1 text-xs text-ink-2">{product.color}</p></div><span className="font-display text-lg">YR</span></div>
    <p className="mt-3 text-xs leading-relaxed text-ink-2">{product.note}</p>
  </article>;
}

export default function Shop() {
  return <main className="y-shop-page" data-testid="shop-page">
    <header className="mx-auto max-w-[1320px] px-5 pb-12 pt-32 sm:px-10 sm:pt-40">
      <p className="label text-ink-2">YUREI · COLLECTION 001</p>
      <div className="mt-5 flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <h1 className="font-display text-5xl leading-[.98] sm:text-6xl lg:text-7xl">La première<br/>collection.</h1>
        <p className="max-w-xs text-sm leading-7 text-ink-2">Quatre déclinaisons, deux coloris. Une même signature, pensée dans les moindres détails.</p>
      </div>
      <div className="mt-8 border-t border-line pt-4 text-xs text-ink-2">04 PIÈCES <span className="px-2">/</span> NOIR & BLANC</div>
    </header>
    <section className="mx-auto grid max-w-[1320px] grid-cols-2 gap-x-4 gap-y-12 px-5 pb-28 sm:gap-x-7 sm:px-10 lg:grid-cols-4" aria-label="Première collection">
      {PRODUCTS.map((product,index)=><Product key={product.id} product={product} index={index}/>)}
    </section>
    <div className="mx-auto max-w-[1320px] px-5 pb-20 sm:px-10"><Link to="/" className="link-u">Retour à l’accueil</Link></div>
  </main>;
}
