#include <iostream>
#include <iomanip>
#include <limits>

int main()
{
    //std::ios::sync_with_stdio(false);
    //std::cin.tie(nullptr);

    /* -------------------------------------------------------
    1. Raport ocen – pętla for
    ------------------------------------------------------- */
    std::cout << "=== Raport ocen ===\n";
    int N;
    std::cout << "Podaj liczbe ocen (N): ";
    if (!(std::cin >> N) || N <= 0)
    {
        std::cout << "N musi byc dodatnie. Sprobuj ponownie.\n";
        return 1;
    }

    int countGood = 0;          // oceny >= 4
    double sum = 0.0;

    for (int i = 0; i < N; ++i)
    {
        double grade;
        std::cout << "Podaj ocene #" << i + 1 << " (liczba > 0): ";
        if (!(std::cin >> grade)) return 1;
        if (grade <= 0)
        {
            std::cout << "Ocena <= 0 zostala odrzucona.\n";
            --i;                  // zliczamy jeszcze raz
            continue;
        }

        sum += grade;
        if (grade >= 4.0)
            ++countGood;
    }

    double average = static_cast<double>(sum) / static_cast<double>(N);
    std::cout << "\nPodsumowanie:\n";
    std::cout << "  Liczba ocen:          " << N << '\n';
    std::cout << "  Liczba ocen >= 4:      " << countGood << '\n';
    std::cout << "  Srednia ocen:        "
              << std::fixed << std::setprecision(2) << average << '\n';

    /* -------------------------------------------------------
    2. Prostokąt – zagnieżdżone for
    ------------------------------------------------------- */
    std::cout << "\n=== Prostokąt (zagnieżdżone for) ===\n";
    int h, w;
    std::cout << "Podaj liczbe wierszy (h): ";
    std::cin >> h;
    std::cout << "Podaj liczbe kolumn (w): ";
    std::cin >> w;

    char ch = '*';               // znak do rysowania
    std::cout << "\nRysuje prostokąt " << h << "x" << w
              << " z '" << ch << "':\n";
    for (int row = 0; row < h; ++row)
    {
        for (int col = 0; col < w; ++col)
            std::cout << ch;
        std::cout << '\n';
    }

    /* -------------------------------------------------------
    3. Silnia – pętla while
    ------------------------------------------------------- */
    std::cout << "\n=== Silnia (while) ===\n";
    int n;
    std::cout << "Podaj liczbe n (silnia n!): ";
    while (!(std::cin >> n) || n < 0)
    {
        if (std::cin.eof()) return 1;
        std::cout << "Nalezy podac n >= 0. Sprobuj ponownie: ";
        std::cin.clear();
        std::cin.ignore(std::numeric_limits<std::streamsize>::max(), '\n');
    }

    long long fact = 1;
    int k = 1;
    while (k <= n)
    {
        fact *= k;
        ++k;
    }
    std::cout << n << "! = " << fact << '\n';

    /* -------------------------------------------------------
    4. Suma 1..k – pętla do-while
    ------------------------------------------------------- */
    std::cout << "\n=== Suma 1..k (do-while) ===\n";
    int ksum;
    std::cout << "Podaj liczbe k: ";
    std::cin >> ksum;

    long long sum_k = 0;
    int i = 1;
    do
    {
        sum_k += i;
        ++i;
    } while (i <= ksum);

    std::cout << "Suma 1 + 2 + ... + " << ksum
              << " = " << sum_k << '\n';

    return 0;
}
