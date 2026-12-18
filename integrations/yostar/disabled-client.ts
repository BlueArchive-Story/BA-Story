export type AccountManagerOptions = {
  onClose?: () => void;
  onAuthChange?: (authenticated: boolean) => void;
};

export const loginEnabled = false;

export function mountAccountManager(container: HTMLElement, options: AccountManagerOptions = {}) {
  const dialog = document.createElement('section');
  dialog.className = 'ba-private-auth-disabled';
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  const title = document.createElement('h3');
  title.textContent = '登录服务未启用';
  const message = document.createElement('p');
  message.textContent = '当前公开版本不包含账号登录模块。配置私有扩展并重新构建后即可启用登录服务。';
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = '关闭';
  button.addEventListener('click', () => options.onClose?.());
  dialog.append(title, message, button);
  container.replaceChildren(dialog);
  return () => container.replaceChildren();
}
