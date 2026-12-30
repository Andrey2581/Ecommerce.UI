// Tudo aqui vai para o navegador de quem acessa: nunca coloque senhas ou chaves secretas.
export interface Environment {
  /** Texto do indicador no topo da tela; nulo em produção. */
  label: string | null;
  apiUrl: string;
}
