import { AccessEvent } from '../models/access-log.model';

export const ACCESS_LOGS_LOCALE = {
  title: 'Acessos',
  hint: 'Os registros são apagados depois de 6 meses.',
  date: 'Data',
  event: 'Evento',
  user: 'Usuário',
  unknownUser: 'E-mail sem conta',
  ipAddress: 'IP',
  device: 'Navegador',
  search: 'Buscar por nome, e-mail ou IP',
  from: 'De',
  to: 'Até',
  all: 'Todos',
  events: {
    Login: 'Entrou',
    Failed: 'Falhou',
    Blocked: 'Bloqueado',
    Logout: 'Saiu',
  } satisfies Record<AccessEvent, string>,
  empty: 'Nenhum acesso encontrado.',
  retry: 'Tentar novamente',
};
