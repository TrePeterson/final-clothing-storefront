# Final Clothing storefront

Final Fashion brings 16 anime-inspired pieces into the Final Clothing shop, from the Final Flash Graphic Tee to the Death Note Notebook. The black, royal blue, orange, white and gold from the Potara Fusion Ledger carry through the storefront and checkout. Final Clothing is backed by the [Spring Boot capstone API](https://github.com/TrePeterson/final-clothing-api). Shoppers can browse clothing and accessories, filter by category, color and price, inspect an item, create an account and place an order.

## Run locally

1. Start the API with the clothing store database. The standard API address is `http://localhost:8080`.
2. Open this folder in IntelliJ and use **Open in Browser** on `index.html`. Alternatively, run `python -m http.server 5500` in this folder and open `http://localhost:5500`.
3. If the local API uses another port, add `?apiPort=18080` to the storefront URL, substituting your port as needed.

## Try the shopping flow

1. Choose **Shop the drop** to browse the anime pieces. Drag or swipe through several cards in one motion. The name and price follow the center card. Let go to settle on it, or select a side card to bring it forward. The arrows also move one piece at a time. **Shop all clothing** opens the full catalog with category, color and price filters.
2. Select the center photo to see the featured piece’s details. Choose **Add to bag** and sign in or create an account.
3. Open **Bag**, change the quantity, then use the shipping-address link to save an address in your profile.
4. Return to **Bag** and choose **Place order**. The receipt shows what you bought, the quantity, and the total. Use **Copy number** to copy the order number.
5. For a demo, note the tee’s stock before buying one. After checkout, return to the collection and compare its updated count with the same product’s `stock` in Insomnia (`GET /products`).

The API handles inventory, prices, user-specific bags and order creation. The client stores the session token in the current browser tab.

![Final Clothing collection](docs/storefront.jpg)

![Anime Drop carousel with the Gojo Satoru Tee selected](docs/anime-drop.jpg)

![Shopping bag with shipping address and order total](docs/checkout.jpg)

![Final Flash Graphic Tee receipt with quantity and total](docs/receipt.jpg)
