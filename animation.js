// --- CONFIG ---
const TRAVERSAL_DURATION = 18; 
const SPAWN_INTERVAL = 4; 
const PARTICLE_COUNT = 40; 

let PRODUCTS = [];
let currentProductIndex = 0;

// --- UTILS ---
const formatPrice = (price) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(price);

// --- SETUP ---
function init() {
  // Safe registration
  if (typeof MotionPathPlugin !== "undefined") gsap.registerPlugin(MotionPathPlugin);
  if (typeof SplitText !== "undefined") gsap.registerPlugin(SplitText);
  if (typeof CustomEase !== "undefined") gsap.registerPlugin(CustomEase);
  
  // Custom Ease (fallback to power1.inOut if not available)
  const waterEase = (typeof CustomEase !== "undefined") 
    ? CustomEase.create("waterFlow", "M0,0 C0.1,0 0.2,0.1 0.3,0.2 0.5,0.4 0.7,0.6 0.8,0.8 0.9,0.9 1,1 1,1")
    : "power1.inOut";

  loadProducts(waterEase);
  createParticles();
  animateAmbient();
}

async function loadProducts(ease) {
  try {
    const response = await fetch("./products.json");
    const data = await response.json();
    PRODUCTS = data.products || [];
    if (PRODUCTS.length > 0) {
      spawnNextProduct(ease);
    }
  } catch (error) {
    console.error("Error loading products:", error);
  }
}

// --- CORE ANIMATION ---
function spawnNextProduct(ease) {
  if (PRODUCTS.length === 0) return;

  const container = document.getElementById("products-container");
  const product = PRODUCTS[currentProductIndex];
  
  // Create Element
  const card = createCardElement(product);
  container.appendChild(card);

  // 1. Main Path Movement
  gsap.to(card, {
    motionPath: {
      path: "#product-path",
      align: "#product-path",
      alignOrigin: [0.5, 0.5],
      autoRotate: false,
      start: 0,
      end: 1,
    },
    duration: TRAVERSAL_DURATION,
    ease: "none", 
    onComplete: () => {
      if(card.parentNode) card.parentNode.removeChild(card);
    }
  });

  // 2. Entrance (Fade + Scale)
  gsap.fromTo(card,
    { opacity: 0, scale: 0.6, rotation: -5 },
    { opacity: 1, scale: 1, rotation: 0, duration: 3, ease: "power2.out" }
  );

  // 3. Exit (Fade out at the end)
  gsap.to(card, {
    opacity: 0,
    scale: 0.8,
    duration: 2,
    delay: TRAVERSAL_DURATION - 2,
    ease: "power2.in"
  });

  // 4. Bobbing Motion (Water effect)
  gsap.to(card, {
    y: "+=20",
    duration: 2 + Math.random(),
    yoyo: true,
    repeat: -1,
    ease: "sine.inOut"
  });

  // 5. Text Reveal inside the card (staggered slightly)
  // Check if SplitText is available, otherwise just fade in
  if (typeof SplitText !== "undefined") {
      // Use simpler animation for card text to avoid layout thrashing
      gsap.from(card.querySelectorAll(".product-name, .price"), {
        y: 10,
        opacity: 0,
        duration: 0.8,
        stagger: 0.1,
        delay: 0.5
      });
  } else {
      gsap.from(card.querySelectorAll(".product-name, .price"), {
        y: 10,
        opacity: 0,
        duration: 0.8,
        delay: 0.5
      });
  }

  // Advance index for next spawn
  currentProductIndex = (currentProductIndex + 1) % PRODUCTS.length;

  // Schedule next spawn
  gsap.delayedCall(SPAWN_INTERVAL, () => spawnNextProduct(ease));
}

function createCardElement(product) {
  const div = document.createElement("div");
  div.className = "product-card";
  
  const price = parseFloat(product.price);
  const discount = parseFloat(product.discounted_price);
  const isDiscounted = discount > 0 && discount < price;
  
  const priceHtml = isDiscounted 
    ? `<span class="old-price">${formatPrice(price)}</span> <span class="price">${formatPrice(discount)}</span>`
    : `<span class="price">${formatPrice(price)}</span>`;

  let labHtml = "";
  if (product.labResults && product.labResults.length) {
    const thc = product.labResults.find(r => r.labTest === "THC");
    if (thc) labHtml = `<div class="lab-badge">${thc.value}% THC</div>`;
  }

  div.innerHTML = `
    ${labHtml}
    <div class="product-image-container">
      <img class="product-image" src="${product.image_url}" alt="${product.name}">
    </div>
    <div class="product-info">
      <span class="product-category">${product.category}</span>
      <h2 class="product-name">${product.name}</h2>
      <div class="price-container">${priceHtml}</div>
      <div class="product-meta">${product.vendor}</div>
    </div>
  `;
  
  gsap.set(div, { opacity: 0 });
  
  return div;
}

// --- AMBIENT ---
function createParticles() {
  const container = document.getElementById("particles-container");
  for(let i=0; i<PARTICLE_COUNT; i++) {
    const p = document.createElement("div");
    p.classList.add("particle");
    container.appendChild(p);
    
    gsap.set(p, {
      x: Math.random() * 1920,
      y: Math.random() * 1080,
      scale: Math.random() * 0.5 + 0.2,
      opacity: Math.random() * 0.3 + 0.1
    });
    
    gsap.to(p, {
      y: "-=150",
      x: "+=50",
      duration: 10 + Math.random() * 10,
      repeat: -1,
      ease: "none",
      modifiers: {
        x: gsap.utils.unitize(x => parseFloat(x) % 1920),
        y: gsap.utils.unitize(y => parseFloat(y) % 1080) 
      }
    });
  }
}

function animateAmbient() {
  gsap.to("#background", {
    scale: 1.05,
    duration: 20,
    repeat: -1,
    yoyo: true,
    ease: "sine.inOut"
  });

  if (typeof SplitText !== "undefined") {
      const split = new SplitText(".main-title", { type: "words,chars" });
      gsap.from(split.chars, {
        opacity: 0,
        y: 20,
        duration: 1.5,
        stagger: 0.03,
        ease: "back.out(1.2)"
      });
  } else {
      gsap.from(".main-title", {
        opacity: 0,
        y: 20,
        duration: 1.5,
        ease: "power2.out"
      });
  }
  
  gsap.from(".subtitle", {
    opacity: 0,
    y: 10,
    duration: 1.5,
    delay: 1,
    ease: "power2.out"
  });
}

window.addEventListener("DOMContentLoaded", init);

