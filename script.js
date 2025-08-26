/* Add pulse animation */
@keyframes pulseBlue {
  0%   { box-shadow: 0 0 0 0 rgba(59,130,246,0.8); }
  70%  { box-shadow: 0 0 0 12px rgba(59,130,246,0); }
  100% { box-shadow: 0 0 0 0 rgba(59,130,246,0); }
}

.btn {
  animation: pulseBlue 2s infinite;
}

document.querySelector(".btn").addEventListener("click", () => {
  console.log("Presave button clicked");
});
