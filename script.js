const STORAGE_KEY = "miao-food-picker-foods";
const DEFAULT_FOODS = ["火锅", "米线", "麻辣烫", "炸鸡架", "螺蛳粉"];
const WHEEL_COLORS = ["#ffd7e5", "#ffd2a6", "#fff1bd", "#ded7ff", "#d7f1ff", "#dcf7df"];

const foodForm = document.querySelector("#foodForm");
const foodInput = document.querySelector("#foodInput");
const foodList = document.querySelector("#foodList");
const foodCount = document.querySelector("#foodCount");
const message = document.querySelector("#message");
const canvas = document.querySelector("#wheelCanvas");
const ctx = canvas.getContext("2d");
const spinButtons = [document.querySelector("#spinButton"), document.querySelector("#spinButtonBottom")];
const resultBox = document.querySelector("#resultBox");

let foods = loadFoods();
let currentRotation = 0;
let isSpinning = false;

function loadFoods() {
  const saved = localStorage.getItem(STORAGE_KEY);

  if (!saved) {
    return [...DEFAULT_FOODS];
  }

  try {
    const parsed = JSON.parse(saved);
    return Array.isArray(parsed) ? parsed.filter(Boolean) : [...DEFAULT_FOODS];
  } catch (error) {
    return [...DEFAULT_FOODS];
  }
}

function saveFoods() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(foods));
}

function showMessage(text, type = "happy") {
  message.textContent = text;
  message.classList.remove("is-happy", "is-warning");
  message.classList.add(type === "warning" ? "is-warning" : "is-happy");
}

function renderFoodList() {
  foodList.innerHTML = "";
  foodCount.textContent = foods.length;

  if (foods.length === 0) {
    const emptyItem = document.createElement("li");
    emptyItem.className = "food-item";
    emptyItem.innerHTML = `
      <span class="food-icon">🐱</span>
      <span class="food-name">小碗空空，快加一点好吃的喵</span>
      <span></span>
    `;
    foodList.appendChild(emptyItem);
    return;
  }

  foods.forEach((food, index) => {
    const item = document.createElement("li");
    item.className = "food-item";

    const icon = document.createElement("span");
    icon.className = "food-icon";
    icon.textContent = index % 2 === 0 ? "🐾" : "🐟";

    const name = document.createElement("span");
    name.className = "food-name";
    name.textContent = food;

    const deleteButton = document.createElement("button");
    deleteButton.className = "delete-btn";
    deleteButton.type = "button";
    deleteButton.title = `删除 ${food}`;
    deleteButton.setAttribute("aria-label", `删除 ${food}`);
    deleteButton.textContent = "×";
    deleteButton.addEventListener("click", () => deleteFood(index));

    item.append(icon, name, deleteButton);
    foodList.appendChild(item);
  });
}

function resizeCanvas() {
  const size = canvas.clientWidth;
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(size * dpr);
  canvas.height = Math.round(size * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawWheel();
}

function drawWheel() {
  const size = canvas.clientWidth || 640;
  const center = size / 2;
  const radius = center - 12;

  ctx.clearRect(0, 0, size, size);
  drawOuterRing(center, radius);

  if (foods.length === 0) {
    drawEmptyWheel(center, radius);
    return;
  }

  const arc = (Math.PI * 2) / foods.length;

  foods.forEach((food, index) => {
    const startAngle = -Math.PI / 2 - arc / 2 + index * arc;
    const endAngle = startAngle + arc;

    ctx.beginPath();
    ctx.moveTo(center, center);
    ctx.arc(center, center, radius - 14, startAngle, endAngle);
    ctx.closePath();
    ctx.fillStyle = WHEEL_COLORS[index % WHEEL_COLORS.length];
    ctx.fill();

    ctx.strokeStyle = "rgba(255, 255, 255, 0.88)";
    ctx.lineWidth = 4;
    ctx.stroke();

    drawFoodText(food, center, radius, startAngle + arc / 2, arc);
  });

  drawInnerGlow(center, radius);
}

function drawOuterRing(center, radius) {
  ctx.beginPath();
  ctx.arc(center, center, radius, 0, Math.PI * 2);
  ctx.fillStyle = "#fffdf8";
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.95)";
  ctx.stroke();
}

function drawInnerGlow(center, radius) {
  const gradient = ctx.createRadialGradient(center, center, radius * 0.08, center, center, radius);
  gradient.addColorStop(0, "rgba(255, 255, 255, 0.2)");
  gradient.addColorStop(0.72, "rgba(255, 255, 255, 0.04)");
  gradient.addColorStop(1, "rgba(255, 159, 189, 0.16)");

  ctx.beginPath();
  ctx.arc(center, center, radius - 14, 0, Math.PI * 2);
  ctx.fillStyle = gradient;
  ctx.fill();
}

function drawEmptyWheel(center, radius) {
  ctx.beginPath();
  ctx.arc(center, center, radius - 14, 0, Math.PI * 2);
  ctx.fillStyle = "#fff1bd";
  ctx.fill();

  ctx.fillStyle = "#8a6978";
  ctx.font = "700 24px Microsoft YaHei, Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("小碗空空喵", center, center - 26);
  ctx.fillText("先添加美食吧", center, center + 14);
}

function drawFoodText(text, center, radius, angle, arc) {
  const textRadius = radius * 0.64;
  const x = center + Math.cos(angle) * textRadius;
  const y = center + Math.sin(angle) * textRadius;
  const safeText = text.length > 8 ? `${text.slice(0, 8)}…` : text;
  const fontSize = Math.max(14, Math.min(24, 118 / Math.max(safeText.length, 4), arc * 48));

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle + Math.PI / 2);
  ctx.fillStyle = "#654d59";
  ctx.font = `900 ${fontSize}px Microsoft YaHei, Arial`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = "rgba(255, 255, 255, 0.82)";
  ctx.shadowBlur = 4;
  ctx.fillText(safeText, 0, 0);
  ctx.restore();
}

function addFood(foodName) {
  const trimmed = foodName.trim();

  if (!trimmed) {
    showMessage("喵～还没有输入美食哦", "warning");
    return;
  }

  if (foods.includes(trimmed)) {
    showMessage(`喵～${trimmed} 已经在小碗里啦`, "warning");
    foodInput.value = "";
    return;
  }

  foods.push(trimmed);
  saveFoods();
  renderAll();
  foodInput.value = "";
  showMessage(`已把 ${trimmed} 放进猫猫菜单啦`);
}

function deleteFood(index) {
  const [removedFood] = foods.splice(index, 1);
  saveFoods();
  renderAll();
  showMessage(`${removedFood} 被猫猫轻轻叼走啦`);
}

function spinWheel() {
  if (isSpinning) {
    return;
  }

  if (foods.length < 2) {
    showMessage("喵～至少添加 2 个美食才能开转哦", "warning");
    bounceResult("再多放一点好吃的进来吧");
    return;
  }

  isSpinning = true;
  setSpinDisabled(true);

  const targetIndex = Math.floor(Math.random() * foods.length);
  const sectorAngle = 360 / foods.length;
  const currentBase = normalizeDegrees(currentRotation);
  const targetRotation = normalizeDegrees(-targetIndex * sectorAngle);
  const extraSpins = 5 + Math.floor(Math.random() * 4);
  const deltaToTarget = normalizeDegrees(targetRotation - currentBase);
  const finalRotation = currentRotation + extraSpins * 360 + deltaToTarget;

  canvas.classList.add("is-spinning");
  currentRotation = finalRotation;
  canvas.style.transform = `rotate(${currentRotation}deg)`;
  showMessage("猫猫正在认真拨转盘喵～");

  window.setTimeout(() => {
    isSpinning = false;
    setSpinDisabled(false);
    canvas.classList.remove("is-spinning");
    showMessage(`抽中 ${foods[targetIndex]} 啦，开饭喵～`);
    bounceResult(`今天就吃：${foods[targetIndex]} 喵～`);
  }, 4900);
}

function normalizeDegrees(degrees) {
  return ((degrees % 360) + 360) % 360;
}

function setSpinDisabled(disabled) {
  spinButtons.forEach((button) => {
    button.disabled = disabled;
  });
}

function bounceResult(text) {
  resultBox.textContent = text;
  resultBox.classList.remove("pop");
  void resultBox.offsetWidth;
  resultBox.classList.add("pop");
}

function renderAll() {
  renderFoodList();
  drawWheel();
}

foodForm.addEventListener("submit", (event) => {
  event.preventDefault();
  addFood(foodInput.value);
});

spinButtons.forEach((button) => {
  button.addEventListener("click", spinWheel);
});

window.addEventListener("resize", resizeCanvas);

renderAll();
resizeCanvas();
saveFoods();
