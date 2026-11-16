import type { Actor } from "./access"

export interface CurrentActorProvider {
  getCurrentActor(): Promise<Actor | null>
}

export const anonymousActorProvider: CurrentActorProvider = {
  async getCurrentActor() {
    return null
  },
}
