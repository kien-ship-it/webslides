const canvas = document.querySelector("#orb");
const context = canvas.getContext("2d");

function draw(time = 0) {
  const width = canvas.width;
  const height = canvas.height;
  const gradient = context.createRadialGradient(150, 90, 20, 220, 130, 220);
  gradient.addColorStop(0, "#ffad9b");
  gradient.addColorStop(0.45, "#1863dc");
  gradient.addColorStop(1, "#071829");
  context.fillStyle = gradient;
  context.fillRect(0, 0, width, height);
  context.strokeStyle = "rgba(255,255,255,0.72)";
  context.lineWidth = 4;
  for (let i = 0; i < 9; i += 1) {
    context.beginPath();
    context.arc(width / 2, height / 2, 24 + i * 18 + Math.sin(time / 600 + i) * 4, 0, Math.PI * 2);
    context.stroke();
  }
  window.requestAnimationFrame(draw);
}

draw();
window.__slideReady = true;
window.dispatchEvent(new CustomEvent("slide:ready"));
