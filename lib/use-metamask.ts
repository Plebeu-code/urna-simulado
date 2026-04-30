"use client";

import { useState, useCallback, useEffect } from "react";

export type MetaMaskStatus =
  | "idle"
  | "not_installed"
  | "connecting"
  | "signing"
  | "verifying"
  | "needs_profile"
  | "registering"
  | "done"
  | "error";

interface ConnectResult {
  ok: boolean;
  needsProfile?: boolean;
  address?: string;
  nonce?: string;
  message?: string;
  redirect?: string;
  error?: string;
}

export function useMetaMask() {
  const [status, setStatus] = useState<MetaMaskStatus>("idle");
  const [address, setAddress] = useState<string | null>(null);
  const [pendingNonce, setPendingNonce] = useState<string | null>(null);
  const [pendingMessage, setPendingMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [isInstalled, setIsInstalled] = useState(false);
  useEffect(() => {
    setIsInstalled(!!window.ethereum);
  }, []);

  const connect = useCallback(async (): Promise<ConnectResult> => {
    setError(null);

    if (!window.ethereum) {
      setStatus("not_installed");
      return { ok: false, error: "MetaMask não instalado" };
    }

    try {
      // 1. Pede permissão para acessar contas
      setStatus("connecting");
      const accounts = (await window.ethereum!.request({
        method: "eth_requestAccounts",
      })) as string[];
      const addr = accounts[0].toLowerCase();
      setAddress(addr);

      // 2. Busca nonce do servidor
      const nonceRes = await fetch(`/api/auth/nonce?address=${addr}`);
      const { nonce, message } = await nonceRes.json();

      // 3. Pede assinatura ao usuário
      setStatus("signing");
      const signature = (await window.ethereum!.request({
        method: "personal_sign",
        params: [message, addr],
      })) as string;

      // 4. Envia ao servidor para verificar
      setStatus("verifying");
      const authRes = await fetch("/api/auth/wallet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ address: addr, signature }),
      });
      const authData = await authRes.json();

      if (!authRes.ok) {
        throw new Error(authData.error || "Falha na autenticação");
      }

      if (authData.needsProfile) {
        // Guarda o nonce novo para usar no cadastro com perfil
        setPendingNonce(authData.nonce);
        setPendingMessage(authData.message);
        setStatus("needs_profile");
        return { ok: true, needsProfile: true, address: addr, nonce: authData.nonce, message: authData.message };
      }

      setStatus("done");
      return { ok: true, redirect: authData.redirect };
    } catch (err: unknown) {
      const msg =
        (err as { code?: number })?.code === 4001
          ? "Você recusou a assinatura na MetaMask."
          : (err as Error)?.message || "Erro ao conectar";
      setError(msg);
      setStatus("error");
      return { ok: false, error: msg };
    }
  }, []);

  const register = useCallback(
    async (profile: {
      name: string;
      cpf: string;
      uf: string;
      cidade: string;
      cep?: string;
      bairro?: string;
      logradouro?: string;
    }): Promise<ConnectResult> => {
      if (!address || !pendingNonce || !pendingMessage) {
        return { ok: false, error: "Sessão inválida. Conecte novamente." };
      }

      try {
        setStatus("signing");
        // Re-assina com o nonce novo gerado pelo servidor para o cadastro
        const signature = (await window.ethereum!.request({
          method: "personal_sign",
          params: [pendingMessage, address],
        })) as string;

        setStatus("registering");
        const res = await fetch("/api/auth/wallet", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ address, signature, profile }),
        });
        const data = await res.json();

        if (!res.ok) {
          throw new Error(data.error || "Falha no cadastro");
        }

        setStatus("done");
        return { ok: true, redirect: data.redirect };
      } catch (err: unknown) {
        const msg =
          (err as { code?: number })?.code === 4001
            ? "Você recusou a assinatura na MetaMask."
            : (err as Error)?.message || "Erro no cadastro";
        setError(msg);
        setStatus("error");
        return { ok: false, error: msg };
      }
    },
    [address, pendingNonce, pendingMessage]
  );

  const reset = useCallback(() => {
    setStatus("idle");
    setAddress(null);
    setPendingNonce(null);
    setPendingMessage(null);
    setError(null);
  }, []);

  return { status, address, error, isInstalled, connect, register, reset };
}

// Tipagem mínima para window.ethereum (EIP-1193)
declare global {
  interface Window {
    ethereum?: {
      request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
      isMetaMask?: boolean;
    };
  }
}
