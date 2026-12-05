import { notifications } from "./notification";

export default function mountNotificationDemo(root: HTMLElement): void {
  let n = 0;
  root.querySelector("#toast")!.addEventListener("click", () =>
    notifications.show({
      heading: "Notifica " + ++n,
      message: "Si chiude da sola dopo 4 secondi.",
    }),
  );
  root.querySelector("#toast-load")!.addEventListener("click", () => {
    const id = notifications.show({
      loading: true,
      heading: "Salvataggio",
      message: "Attendi…",
      autoClose: false,
    });
    setTimeout(
      () =>
        notifications.update(id, {
          loading: false,
          color: "success",
          heading: "Fatto",
          message: "Dati salvati.",
          autoClose: 2500,
        }),
      1500,
    );
  });
  root.querySelector("#toast-bottom")!.addEventListener("click", () =>
    notifications.show({
      message: "Snackbar in basso",
      position: "bottom-center",
      color: "info",
    }),
  );
}
