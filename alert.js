function showalert(message) {
  return new Promise((resolve) => {
    let alertBox = document.getElementById("customAlert");

    if (!alertBox) {
      alertBox = document.createElement("div");
      alertBox.id = "customAlert";

      alertBox.innerHTML = `
        <div class="alert-content">
          <i class="fa-solid fa-circle-info" aria-hidden="true"></i>
          <span class="alert-message"></span>
        </div>
        <button class="alert-ok" type="button">OK</button>
      `;

      document.body.appendChild(alertBox);

      const style = document.createElement("style");
      style.textContent = `
        #customAlert {
          position: fixed;
          z-index: 9999;
          top: 24px;
          left: 50%;
          width: min(420px, calc(100% - 32px));
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 14px;
          padding: 14px 16px;
          border: 1px solid #bdeee2;
          border-radius: 12px;
          color: #239880;
          background: #e7f8f3;
          box-shadow: 0 12px 30px rgba(43, 182, 154, .18);
          font-family: "Segoe UI", Tahoma, Geneva, Verdana, sans-serif;
          transform: translateX(-50%);
        }

        #customAlert .alert-content {
          display: flex;
          align-items: center;
          gap: 10px;
          font-size: 14px;
          font-weight: 600;
        }

        #customAlert .alert-content i {
          color: #2bb69a;
          font-size: 18px;
        }

        #customAlert .alert-ok {
          padding: 8px 16px;
          border: 0;
          border-radius: 8px;
          color: #fff;
          background: #2bb69a;
          cursor: pointer;
          font-weight: 700;
        }

        #customAlert .alert-ok:hover {
          background: #239880;
        }
      `;

      document.head.appendChild(style);
    }

    alertBox.querySelector(".alert-message").textContent = message;

    alertBox.querySelector(".alert-ok").onclick = function () {
      alertBox.remove();
      resolve();
    };
  });
}