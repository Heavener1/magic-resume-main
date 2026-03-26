import { ProxyAgent, setGlobalDispatcher } from "undici";

let proxyDispatcherInitialized = false;

export const ensureQwenProxyDispatcher = () => {
  if (proxyDispatcherInitialized) return;

  const proxyUrl =
    process.env.HTTPS_PROXY ||
    process.env.https_proxy ||
    process.env.HTTP_PROXY ||
    process.env.http_proxy;

  if (!proxyUrl) {
    proxyDispatcherInitialized = true;
    return;
  }

  try {
    setGlobalDispatcher(new ProxyAgent(proxyUrl));
  } catch (error) {
    console.warn("Failed to initialize proxy dispatcher for Qwen:", error);
  } finally {
    proxyDispatcherInitialized = true;
  }
};

export const formatQwenErrorMessage = async (response: Response) => {
  let details = "";

  try {
    const data = await response.json();
    details =
      data?.error?.message ||
      data?.message ||
      (typeof data === "string" ? data : JSON.stringify(data));
  } catch (error) {}

  return details || `Qwen request failed with status ${response.status}`;
};
