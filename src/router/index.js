import { createRouter, createWebHistory } from 'vue-router'

import Home from '../views/Home.vue'
import Characters from '../views/Characters.vue'
import CharacterDetail from '../views/CharacterDetail.vue'
import Weapons from '../views/Weapons.vue'
import WeaponDetail from '../views/WeaponDetail.vue'
import Artifacts from '../views/Artifacts.vue'
import ArtifactSetDetail from '../views/ArtifactSetDetail.vue'
import Materials from '../views/Materials.vue'
import Food from '../views/Food.vue'
import Handbook from '../views/Handbook.vue'
import Ingredients from '../views/Ingredients.vue'
import Monsters from '../views/Monsters.vue'
import ServerControls from '../views/ServerControls.vue'

export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'home', component: Home },
    { path: '/characters', name: 'characters', component: Characters },
    { path: '/characters/:id', name: 'character-detail', component: CharacterDetail },
    { path: '/weapons', name: 'weapons', component: Weapons },
    { path: '/weapons/:id', name: 'weapon-detail', component: WeaponDetail },
    { path: '/artifacts', name: 'artifacts', component: Artifacts },
    { path: '/artifacts/:id', name: 'artifact-set-detail', component: ArtifactSetDetail },
    { path: '/materials', name: 'materials', component: Materials },
    { path: '/food', name: 'food', component: Food },
    { path: '/handbook', name: 'handbook', component: Handbook },
    { path: '/ingredients', name: 'ingredients', component: Ingredients },
    { path: '/monsters', name: 'monsters', component: Monsters },
    { path: '/server', name: 'server', component: ServerControls },
  ],
  scrollBehavior() {
    return { top: 0 }
  },
})
